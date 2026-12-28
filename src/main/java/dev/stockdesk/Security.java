package dev.stockdesk;

import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
class Security {
    @Bean
    BCryptPasswordEncoder encoder() { return new BCryptPasswordEncoder(); }

    @Bean
    UserDetailsService users(Accounts accounts, BCryptPasswordEncoder encoder,
                             @Value("${stockdesk.password}") String password) {
        if (password.isBlank() || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
            throw new IllegalArgumentException("Set a valid APP_PASSWORD.");
        String hash = encoder.encode(password);
        return login -> {
            String name = login.toLowerCase(Locale.ROOT);
            if ("manager".equals(name))
                return User.withUsername(name).password(hash).roles("ADMIN").build();
            Staff s = accounts.findByUsername(name)
                .orElseThrow(() -> new UsernameNotFoundException("Unknown user"));
            return User.withUsername(s.username).password(s.passwordHash)
                .disabled(!s.enabled).roles("EMPLOYEE").build();
        };
    }

    @Bean
    SecurityFilterChain chain(HttpSecurity http, Accounts accounts) throws Exception {
        // Check enabled status on each API request, including existing sessions.
        http.authorizeHttpRequests(auth -> auth
            .requestMatchers("/login.html","/login.js","/style.css","/health","/error").permitAll()
            .requestMatchers(HttpMethod.GET,"/api/csrf").permitAll()
            .requestMatchers("/api/accounts/**","/api/accounts").hasRole("ADMIN")
            .requestMatchers(HttpMethod.DELETE,"/api/**").hasRole("ADMIN")
            .requestMatchers("/api/**").access((source, context) -> {
                var user = source.get();
                boolean allowed = user.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN") ||
                        (a.getAuthority().equals("ROLE_EMPLOYEE") &&
                        accounts.findByUsername(user.getName()).map(s -> s.enabled).orElse(false)));
                return new org.springframework.security.authorization.AuthorizationDecision(allowed);
            })
            .anyRequest().authenticated())
            .exceptionHandling(e -> e.defaultAuthenticationEntryPointFor(
                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                req -> req.getServletPath().startsWith("/api/")))
            .formLogin(f -> f.loginPage("/login.html").loginProcessingUrl("/login")
                .defaultSuccessUrl("/",true).failureUrl("/login.html?error").permitAll())
            .logout(l -> l.logoutSuccessUrl("/login.html"));
        return http.build();
    }
}

package dev.stockdesk;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api")
@Transactional
class DirectoryApi {
    private final CategoryRepository categories;
    private final Contacts contacts;
    private final Accounts accounts;
    private final BCryptPasswordEncoder encoder;

    DirectoryApi(CategoryRepository categories, Contacts contacts, Accounts accounts, BCryptPasswordEncoder encoder) {
        this.categories = categories;
        this.contacts = contacts;
        this.accounts = accounts;
        this.encoder = encoder;
    }

    record Group(@NotBlank @Size(max=80) String name, @Size(max=255) String description) {}
    record Person(@NotNull @Pattern(regexp="customers|suppliers") String kind,
                  @NotBlank @Size(max=80) String name, @Size(max=24) String phone,
                  @Email @Size(max=180) String email) {}
    record Login(@NotBlank @Pattern(regexp="[A-Za-z0-9._-]{3,40}") String username,
                 @NotBlank @Size(min=12,max=72) String password) {}

    @GetMapping("/categories")
    List<Category> categories() { return categories.findAll(); }

    @PostMapping("/categories")
    @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
    Category add(@Valid @RequestBody Group req) { return save(new Category(),req); }

    @PutMapping("/categories/{id}")
    Category edit(@PathVariable long id,@Valid @RequestBody Group req) {
        return save(categories.findById(id).orElseThrow(),req);
    }

    private Category save(Category category,Group req) {
        category.name = req.name().trim();
        category.description = req.description();
        return categories.save(category);
    }

    @DeleteMapping("/categories/{id}")
    void remove(@PathVariable long id) { categories.delete(categories.findById(id).orElseThrow()); }

    @GetMapping("/contacts")
    List<Contact> contacts() { return contacts.findAll(); }

    @PostMapping("/contacts")
    Contact addPerson(@Valid @RequestBody Person req) { return save(new Contact(),req); }

    @PutMapping("/contacts/{id}")
    Contact editPerson(@PathVariable long id,@Valid @RequestBody Person req) {
        return save(contacts.findById(id).orElseThrow(),req);
    }

    private Contact save(Contact contact, Person req) {
        if (contact.id != null && !contact.kind.equals(req.kind()))
            throw new IllegalArgumentException("Contact type cannot change.");
        contact.kind = req.kind();
        contact.name = req.name().trim();
        contact.phone = req.phone();
        contact.email = req.email();
        return contacts.save(contact);
    }

    @DeleteMapping("/contacts/{id}")
    void removePerson(@PathVariable long id) { contacts.delete(contacts.findById(id).orElseThrow()); }

    @GetMapping("/accounts")
    List<Staff> accounts() { return accounts.findAll(); }

    @PostMapping("/accounts")
    Staff register(@Valid @RequestBody Login req) {
        Staff s = new Staff();
        s.username = req.username().toLowerCase(Locale.ROOT);
        if (s.username.equals("manager")) throw new IllegalArgumentException("Reserved username.");
        if (req.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
            throw new IllegalArgumentException("Password exceeds 72 bytes.");
        s.passwordHash = encoder.encode(req.password());
        s.enabled = true;
        return accounts.save(s);
    }

    record Access(@NotNull Boolean enabled) {}
    @PutMapping("/accounts/{id}")
    void access(@PathVariable long id, @Valid @RequestBody Access req) {
        accounts.findById(id).orElseThrow().enabled = req.enabled();
    }
}

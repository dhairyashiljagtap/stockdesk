package dev.stockdesk;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name="staff_account")
public class Staff {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    public Long id;
    @Column(unique=true, nullable=false)
    public String username;
    @JsonIgnore
    public String passwordHash;
    public boolean enabled;
}

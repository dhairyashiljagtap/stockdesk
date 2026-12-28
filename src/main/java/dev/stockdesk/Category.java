package dev.stockdesk;

import jakarta.persistence.*;

@Entity
public class Category {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    public Long id;
    @Column(unique=true,nullable=false,length=80)
    public String name;
    public String description;
}

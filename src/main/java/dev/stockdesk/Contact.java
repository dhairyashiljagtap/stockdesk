package dev.stockdesk;

import jakarta.persistence.*;

@Entity
@Table(uniqueConstraints=@UniqueConstraint(columnNames={"kind","name"}))
public class Contact {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    public Long id;
    @Column(nullable=false,length=12)
    public String kind;
    @Column(nullable=false,length=80)
    public String name;
    public String phone;
    public String email;
}

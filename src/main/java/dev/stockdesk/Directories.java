package dev.stockdesk;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

interface CategoryRepository extends JpaRepository<Category, Long> {}
interface Contacts extends JpaRepository<Contact, Long> {}
interface Accounts extends JpaRepository<Staff, Long> {
    Optional<Staff> findByUsername(String username);
}

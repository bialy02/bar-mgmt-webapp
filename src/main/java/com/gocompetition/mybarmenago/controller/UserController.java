package com.gocompetition.mybarmenago.controller;

import com.gocompetition.mybarmenago.model.entity.AppUser;
import com.gocompetition.mybarmenago.model.enums.UserRole;
import com.gocompetition.mybarmenago.repository.AppUserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final AppUserRepository appUserRepository;
    private final PasswordEncoder passwordEncoder;

    public UserController(AppUserRepository appUserRepository, PasswordEncoder passwordEncoder) {
        this.appUserRepository = appUserRepository;
        this.passwordEncoder = passwordEncoder;
    }



    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> list() {
        List<Map<String, Object>> result = new ArrayList<>();
        appUserRepository.findAll().forEach(u -> result.add(toDto(u)));
        return ResponseEntity.ok(result);
    }



    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> get(@PathVariable UUID id) {
        return appUserRepository.findById(id)
                .map(u -> ResponseEntity.ok(toDto(u)))
                .orElse(ResponseEntity.notFound().build());
    }



    @PostMapping
    public ResponseEntity<?> create(@RequestBody Map<String, Object> body) {
        String email = (String) body.get("email");
        String password = (String) body.get("password");
        String fullName = (String) body.get("fullName");
        String roleStr = (String) body.getOrDefault("role", "EMPLOYEE");

        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email jest wymagany"));
        }
        if (password == null || password.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Hasło jest wymagane"));
        }
        if (appUserRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Użytkownik z tym emailem już istnieje"));
        }

        AppUser user = new AppUser();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setFullName(fullName);
        user.setRole(parseRole(roleStr));
        user.setActive(true);
        user.setCreatedAt(OffsetDateTime.now());
        user.setUpdatedAt(OffsetDateTime.now());

        AppUser saved = appUserRepository.save(user);
        return ResponseEntity.ok(toDto(saved));
    }



    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable UUID id, @RequestBody Map<String, Object> body) {
        Optional<AppUser> opt = appUserRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        AppUser user = opt.get();

        if (body.containsKey("email")) {
            String newEmail = (String) body.get("email");
            if (!newEmail.equals(user.getEmail()) && appUserRepository.findByEmail(newEmail).isPresent()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Użytkownik z tym emailem już istnieje"));
            }
            user.setEmail(newEmail);
        }
        if (body.containsKey("fullName")) {
            user.setFullName((String) body.get("fullName"));
        }
        if (body.containsKey("role")) {
            user.setRole(parseRole((String) body.get("role")));
        }
        if (body.containsKey("password")) {
            String pw = (String) body.get("password");
            if (pw != null && !pw.isBlank()) {
                user.setPasswordHash(passwordEncoder.encode(pw));
            }
        }
        user.setUpdatedAt(OffsetDateTime.now());

        AppUser saved = appUserRepository.save(user);
        return ResponseEntity.ok(toDto(saved));
    }



    @PatchMapping("/{id}")
    public ResponseEntity<?> patch(@PathVariable UUID id, @RequestBody Map<String, Object> body) {
        Optional<AppUser> opt = appUserRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        AppUser user = opt.get();

        if (body.containsKey("isActive")) {
            Object val = body.get("isActive");
            if (val instanceof Boolean) {
                user.setActive((Boolean) val);
            }
        }
        user.setUpdatedAt(OffsetDateTime.now());

        AppUser saved = appUserRepository.save(user);
        return ResponseEntity.ok(toDto(saved));
    }


    private Map<String, Object> toDto(AppUser u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("email", u.getEmail());
        m.put("fullName", u.getFullName());
        m.put("role", u.getRole() != null ? u.getRole().name() : "EMPLOYEE");
        m.put("isActive", u.isActive());
        m.put("createdAt", u.getCreatedAt());

        return m;
    }

    private UserRole parseRole(String role) {
        try {
            return UserRole.valueOf(role.toUpperCase());
        } catch (Exception e) {
            return UserRole.EMPLOYEE;
        }
    }
}


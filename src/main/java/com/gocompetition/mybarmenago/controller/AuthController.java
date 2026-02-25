package com.gocompetition.mybarmenago.controller;

import com.gocompetition.mybarmenago.repository.AppUserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AppUserRepository appUserRepository;

    public AuthController(AppUserRepository appUserRepository) {
        this.appUserRepository = appUserRepository;
    }


    @GetMapping("/me")
    public ResponseEntity<?> me(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Not authenticated"));
        }

        return appUserRepository.findByEmail(principal.getUsername())
            .map(user -> ResponseEntity.ok(Map.of(
                "email",    user.getEmail(),
                "fullName", user.getFullName() != null ? user.getFullName() : "",
                "role",     user.getRole().name()
            )))
            .orElse(ResponseEntity.status(401).build());
    }
}


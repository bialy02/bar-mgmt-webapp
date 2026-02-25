package com.gocompetition.mybarmenago.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Obsługuje SPA fallback – wszystkie ścieżki nie zaczynające się od /api ani /assets
 * są przekierowywane do index.html, żeby React Router mógł obsłużyć routing po stronie klienta.
 */
@Controller
public class SpaController {

    @RequestMapping(value = {
            "/",
            "/login",
            "/dashboard",
            "/tables",
            "/orders",
            "/orders/**",
            "/reservations",
            "/reservations/**",
            "/menu",
            "/menu/**",
            "/inventory",
            "/inventory/**",
            "/payments",
            "/payments/**",
            "/reports",
            "/settings"
    })
    public String index() {
        return "forward:/index.html";
    }
}


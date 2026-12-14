package com.tranning.support_ticket_system.util;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;

@Component
public class JWTUtil {
    @Value("${jwt.secret}")
    private String secret;
    @Value("${jwt.expiration}")
    private long expiration;


    public SecretKey getkey() {
        return Keys.hmacShaKeyFor(secret.getBytes());
    }


    public String generateToken(String email) {
        long current_time = System.currentTimeMillis();

        return Jwts.builder()
                .subject(email)
                .expiration(new Date(current_time + expiration))
                .issuedAt(new Date(current_time))
                .signWith(getkey())
                .compact();

    }

    public String extractUsername(String token) {
        return extractToken(token).getSubject();
    }

    public Boolean validateToken(UserDetails userDetails, String username, String token) {
        return username.equals(userDetails.getUsername()) && !IsTokenExpired(token);
    }

    public Boolean IsTokenExpired(String token) {
        return extractToken(token).getExpiration().before(new Date());
    }

    public Claims extractToken(String token) {
        return Jwts.parser()
                .verifyWith(getkey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }


}

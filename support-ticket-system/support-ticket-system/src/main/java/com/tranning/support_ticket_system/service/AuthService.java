package com.tranning.support_ticket_system.service;

import com.tranning.support_ticket_system.dto.request.AuthenticationRequest;
import com.tranning.support_ticket_system.dto.request.UserRequest;
import com.tranning.support_ticket_system.dto.response.AuthenticationResponse;
import com.tranning.support_ticket_system.entity.User;
import com.tranning.support_ticket_system.mapper.UserMapper;
import com.tranning.support_ticket_system.repository.UserRepository;
import com.tranning.support_ticket_system.util.JWTUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userDetailsRepo;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JWTUtil jwtUtil;

    @Transactional
    public AuthenticationResponse register(UserRequest request) {
        if (userDetailsRepo.findByEmailIgnoreCase(request.email()).isPresent()) {
            throw new IllegalArgumentException("Email already in use");
        }
        User user = userMapper.toEntity(request);
        user.setPassword(passwordEncoder.encode(request.password()));
        userDetailsRepo.save(user);
        String token = jwtUtil.generateToken(user.getEmail());
        return new AuthenticationResponse(token);
    }
}
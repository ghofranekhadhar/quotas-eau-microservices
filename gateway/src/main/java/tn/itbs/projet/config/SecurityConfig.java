package tn.itbs.projet.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsConfigurationSource;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;
import reactor.core.publisher.Mono;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

	@Bean
	public SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity http) {
		http
			.cors(cors -> cors.configurationSource(corsConfigurationSource()))
			.csrf(ServerHttpSecurity.CsrfSpec::disable)
			.authorizeExchange(exchanges -> exchanges
				// OPTIONS et /actuator/health sans authentification
				.pathMatchers(HttpMethod.OPTIONS, "/**").permitAll()
				.pathMatchers("/actuator/health").permitAll()
				// GET accessible à ADMIN et LECTEUR
				.pathMatchers(HttpMethod.GET, "/**").hasAnyAuthority("ROLE_ADMIN", "ROLE_LECTEUR")
				// POST, PUT, PATCH, DELETE réservés à ADMIN
				.pathMatchers(HttpMethod.POST, "/**").hasAuthority("ROLE_ADMIN")
				.pathMatchers(HttpMethod.PUT, "/**").hasAuthority("ROLE_ADMIN")
				.pathMatchers(HttpMethod.PATCH, "/**").hasAuthority("ROLE_ADMIN")
				.pathMatchers(HttpMethod.DELETE, "/**").hasAuthority("ROLE_ADMIN")
				// Toutes les autres requêtes nécessitent une authentification
				.anyExchange().authenticated()
			)
			.oauth2ResourceServer(oauth2 -> oauth2
				.jwt(jwt -> jwt.jwtAuthenticationConverter(grantedAuthoritiesExtractor()))
			);
		
		return http.build();
	}

	/**
	 * Convertit les rôles Keycloak (realm_access.roles) en autorités Spring Security
	 * avec le préfixe ROLE_
	 */
	private org.springframework.core.convert.converter.Converter<org.springframework.security.oauth2.jwt.Jwt, Mono<org.springframework.security.authentication.AbstractAuthenticationToken>> grantedAuthoritiesExtractor() {
		return jwt -> {
			Map<String, Object> realmAccess = jwt.getClaim("realm_access");
			Collection<GrantedAuthority> authorities;
			
			if (realmAccess == null || !realmAccess.containsKey("roles")) {
				authorities = List.of();
			} else {
				@SuppressWarnings("unchecked")
				Collection<String> roles = (Collection<String>) realmAccess.get("roles");
				authorities = roles.stream()
						.map(role -> new SimpleGrantedAuthority("ROLE_" + role))
						.collect(Collectors.toList());
			}
			
			org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken authenticationToken = 
					new org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken(jwt, authorities);
			
			return Mono.just(authenticationToken);
		};
	}

	@Bean
	public CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration config = new CorsConfiguration();
		config.setAllowedOrigins(List.of("http://localhost:4200"));
		config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
		config.setAllowedHeaders(List.of("*"));
		config.setAllowCredentials(true);
		config.setExposedHeaders(List.of("Authorization"));
		config.setMaxAge(3600L);
		
		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", config);
		return source;
	}

}

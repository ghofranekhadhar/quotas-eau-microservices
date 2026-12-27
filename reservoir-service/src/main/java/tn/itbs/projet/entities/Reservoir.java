package tn.itbs.projet.entities;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Entity
@Table(name = "reservoirs")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Reservoir {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private String nom;

	@Column(nullable = false)
	private String localisation;

	@Column(nullable = false)
	private Double capacite;

	@Column(nullable = false)
	private Double niveauActuel;

	@OneToMany(mappedBy = "reservoir", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
	private List<MesureNiveau> mesures;

}

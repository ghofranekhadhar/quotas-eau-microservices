package tn.itbs.projet.clients;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReservoirInfo {

	private Long id;
	private String nom;
	private String localisation;
	private Double capacite;
	private Double niveauActuel;

}

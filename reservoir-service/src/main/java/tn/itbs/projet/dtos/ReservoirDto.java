package tn.itbs.projet.dtos;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReservoirDto {

	private Long id;
	private String nom;
	private String localisation;
	private Double capacite;
	private Double niveauActuel;

}

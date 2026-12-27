package tn.itbs.projet.dtos;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegionDto {

	private Long id;
	private String nom;
	private Double superficieAgricole;
	private Double besoinEau;
	private Integer priorite;

}

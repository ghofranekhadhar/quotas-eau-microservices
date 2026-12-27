package tn.itbs.projet.dtos;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MesureNiveauDto {

	private Long id;
	private Long reservoirId;
	private Double volume;
	private LocalDateTime dateMesure;

}

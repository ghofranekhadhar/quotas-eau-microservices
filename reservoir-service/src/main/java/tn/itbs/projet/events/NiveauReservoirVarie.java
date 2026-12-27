package tn.itbs.projet.events;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class NiveauReservoirVarie {

	private UUID eventId;
	private Integer version;
	private Long reservoirId;
	private Double ancienNiveau;
	private Double nouveauNiveau;
	private Double capacite;
	
	@JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
	private LocalDateTime dateEvenement;

}

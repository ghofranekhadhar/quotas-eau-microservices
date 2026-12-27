package tn.itbs.projet.dtos;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PlanDistributionDto {

	private Long id;
	private Long regionId;
	private Long reservoirId;
	private Double volumeAttribue;
	private LocalDateTime datePlanifiee;

}

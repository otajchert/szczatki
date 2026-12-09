package pl.szczatki.works;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "work_type")
public class WorkType {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private String namePl;
	private String nameEn;

	public Long getId() {
		return id;
	}

	public String getNamePl() {
		return namePl;
	}

	public void setNamePl(String namePl) {
		this.namePl = namePl;
	}

	public String getNameEn() {
		return nameEn;
	}

	public void setNameEn(String nameEn) {
		this.nameEn = nameEn;
	}
}

package pl.szczatki.works;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import pl.szczatki.events.Event;

@Entity
public class Work {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@JdbcTypeCode(SqlTypes.CHAR)
	private UUID id;

	private String slug;
	private String titlePl;
	private String titleEn;

	@Column(columnDefinition = "mediumtext")
	private String descriptionPl;

	@Column(columnDefinition = "mediumtext")
	private String descriptionEn;

	private int year;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	private WorkType type;

	@ManyToMany
	@JoinTable(name = "work_author", joinColumns = @JoinColumn(name = "work_id"),
			inverseJoinColumns = @JoinColumn(name = "author_id"))
	@OrderColumn(name = "sort_order")
	private List<Author> authors = new ArrayList<>();

	@ManyToMany
	@JoinTable(name = "work_event", joinColumns = @JoinColumn(name = "work_id"),
			inverseJoinColumns = @JoinColumn(name = "event_id"))
	private Set<Event> events = new HashSet<>();

	private String techniquePl;
	private String techniqueEn;
	private String dimensions;

	@JdbcTypeCode(SqlTypes.CHAR)
	private UUID mainMediaId;

	@CreationTimestamp
	private Instant createdAt;

	@UpdateTimestamp
	private Instant updatedAt;

	public UUID getId() {
		return id;
	}

	public String getSlug() {
		return slug;
	}

	public void setSlug(String slug) {
		this.slug = slug;
	}

	public String getTitlePl() {
		return titlePl;
	}

	public void setTitlePl(String titlePl) {
		this.titlePl = titlePl;
	}

	public String getTitleEn() {
		return titleEn;
	}

	public void setTitleEn(String titleEn) {
		this.titleEn = titleEn;
	}

	public String getDescriptionPl() {
		return descriptionPl;
	}

	public void setDescriptionPl(String descriptionPl) {
		this.descriptionPl = descriptionPl;
	}

	public String getDescriptionEn() {
		return descriptionEn;
	}

	public void setDescriptionEn(String descriptionEn) {
		this.descriptionEn = descriptionEn;
	}

	public int getYear() {
		return year;
	}

	public void setYear(int year) {
		this.year = year;
	}

	public WorkType getType() {
		return type;
	}

	public void setType(WorkType type) {
		this.type = type;
	}

	public List<Author> getAuthors() {
		return authors;
	}

	public Set<Event> getEvents() {
		return events;
	}

	public String getTechniquePl() {
		return techniquePl;
	}

	public void setTechniquePl(String techniquePl) {
		this.techniquePl = techniquePl;
	}

	public String getTechniqueEn() {
		return techniqueEn;
	}

	public void setTechniqueEn(String techniqueEn) {
		this.techniqueEn = techniqueEn;
	}

	public String getDimensions() {
		return dimensions;
	}

	public void setDimensions(String dimensions) {
		this.dimensions = dimensions;
	}

	public UUID getMainMediaId() {
		return mainMediaId;
	}

	public void setMainMediaId(UUID mainMediaId) {
		this.mainMediaId = mainMediaId;
	}
}

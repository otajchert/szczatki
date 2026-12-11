package pl.szczatki.events;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

@Entity
public class Event {

	public enum Status {
		ONGOING, UPCOMING, PAST
	}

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

	private LocalDate startDate;
	private LocalDate endDate;
	private String timeInfo;
	private String venueName;
	private String venueAddress;
	private String externalUrl;

	@JdbcTypeCode(SqlTypes.CHAR)
	private UUID posterMediaId;

	@CreationTimestamp
	private Instant createdAt;

	@UpdateTimestamp
	private Instant updatedAt;

	// one-day event = no end date
	public LocalDate lastDay() {
		return endDate != null ? endDate : startDate;
	}

	// today = date in Warsaw
	public Status status(LocalDate today) {
		if (startDate.isAfter(today)) {
			return Status.UPCOMING;
		}
		return lastDay().isBefore(today) ? Status.PAST : Status.ONGOING;
	}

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

	public LocalDate getStartDate() {
		return startDate;
	}

	public void setStartDate(LocalDate startDate) {
		this.startDate = startDate;
	}

	public LocalDate getEndDate() {
		return endDate;
	}

	public void setEndDate(LocalDate endDate) {
		this.endDate = endDate;
	}

	public String getTimeInfo() {
		return timeInfo;
	}

	public void setTimeInfo(String timeInfo) {
		this.timeInfo = timeInfo;
	}

	public String getVenueName() {
		return venueName;
	}

	public void setVenueName(String venueName) {
		this.venueName = venueName;
	}

	public String getVenueAddress() {
		return venueAddress;
	}

	public void setVenueAddress(String venueAddress) {
		this.venueAddress = venueAddress;
	}

	public String getExternalUrl() {
		return externalUrl;
	}

	public void setExternalUrl(String externalUrl) {
		this.externalUrl = externalUrl;
	}

	public UUID getPosterMediaId() {
		return posterMediaId;
	}

	public void setPosterMediaId(UUID posterMediaId) {
		this.posterMediaId = posterMediaId;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}
}

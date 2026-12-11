package pl.szczatki.site;

import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;

// text pages, for now only 'about'
@Entity
public class Page {

	public static final String ABOUT = "about";

	@Id
	@JdbcTypeCode(SqlTypes.CHAR)
	private UUID id;

	private String pageKey;

	@Column(columnDefinition = "mediumtext")
	private String contentPl;

	@Column(columnDefinition = "mediumtext")
	private String contentEn;

	@JdbcTypeCode(SqlTypes.CHAR)
	private UUID photoMediaId;

	protected Page() {
	}

	public UUID getId() {
		return id;
	}

	public String getContentPl() {
		return contentPl;
	}

	public void setContentPl(String contentPl) {
		this.contentPl = contentPl;
	}

	public String getContentEn() {
		return contentEn;
	}

	public void setContentEn(String contentEn) {
		this.contentEn = contentEn;
	}

	public UUID getPhotoMediaId() {
		return photoMediaId;
	}

	public void setPhotoMediaId(UUID photoMediaId) {
		this.photoMediaId = photoMediaId;
	}
}

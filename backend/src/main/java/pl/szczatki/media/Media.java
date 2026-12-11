package pl.szczatki.media;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
public class Media {

	public static final String WORK = "WORK";
	public static final String EVENT = "EVENT";
	public static final String PAGE = "PAGE";

	@Id
	@JdbcTypeCode(SqlTypes.CHAR)
	private UUID id;

	// IMAGE, TODO VIDEO_EMBED some day
	private String type;
	private String originalFile;
	private int width;
	private int height;
	private String altPl;
	private String altEn;
	private String ownerType;

	@JdbcTypeCode(SqlTypes.CHAR)
	private UUID ownerId;

	private int sortOrder;

	@CreationTimestamp
	private Instant createdAt;

	protected Media() {
	}

	public Media(UUID id, Images.Saved saved, String ownerType, UUID ownerId, int sortOrder) {
		this.id = id;
		this.type = "IMAGE";
		this.originalFile = saved.originalFile();
		this.width = saved.width();
		this.height = saved.height();
		this.ownerType = ownerType;
		this.ownerId = ownerId;
		this.sortOrder = sortOrder;
	}

	public UUID getId() {
		return id;
	}

	public String getOriginalFile() {
		return originalFile;
	}

	public int getWidth() {
		return width;
	}

	public int getHeight() {
		return height;
	}

	public String getAltPl() {
		return altPl;
	}

	public String getAltEn() {
		return altEn;
	}

	public void setAltPl(String altPl) {
		this.altPl = altPl;
	}

	public void setAltEn(String altEn) {
		this.altEn = altEn;
	}

	public UUID getOwnerId() {
		return ownerId;
	}
}

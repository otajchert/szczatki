package pl.szczatki.site;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embeddable;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;

// contact details for the footer and about us, one row (id 1)
@Entity
public class SiteSettings {

	public static final int ID = 1;

	@Embeddable
	public record Social(String label, String url) {
	}

	@Id
	private Integer id;

	private String address;
	private String email;
	private String privacyNotePl;
	private String privacyNoteEn;

	@ElementCollection
	@CollectionTable(name = "site_social", joinColumns = @JoinColumn(name = "settings_id"))
	@OrderColumn(name = "sort_order")
	private List<Social> socials = new ArrayList<>();

	protected SiteSettings() {
	}

	public String getAddress() {
		return address;
	}

	public void setAddress(String address) {
		this.address = address;
	}

	public String getEmail() {
		return email;
	}

	public void setEmail(String email) {
		this.email = email;
	}

	public String getPrivacyNotePl() {
		return privacyNotePl;
	}

	public void setPrivacyNotePl(String privacyNotePl) {
		this.privacyNotePl = privacyNotePl;
	}

	public String getPrivacyNoteEn() {
		return privacyNoteEn;
	}

	public void setPrivacyNoteEn(String privacyNoteEn) {
		this.privacyNoteEn = privacyNoteEn;
	}

	public List<Social> getSocials() {
		return socials;
	}
}

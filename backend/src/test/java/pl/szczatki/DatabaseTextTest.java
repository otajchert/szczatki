package pl.szczatki;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class DatabaseTextTest {

	@Autowired
	JdbcTemplate jdbc;

	@Test
	void migrationsRanAndDatabaseUsesPolishCollation() {
		Integer applied = jdbc.queryForObject(
				"SELECT COUNT(*) FROM flyway_schema_history WHERE success = 1", Integer.class);
		assertThat(applied).isGreaterThanOrEqualTo(1);
		assertThat(jdbc.queryForObject("SELECT @@collation_database", String.class))
				.isEqualTo("utf8mb4_pl_0900_ai_ci");
	}

	@Test
	void polishLettersAndEmojiSurviveRoundTrip() {
		String text = "ąęśćżźół ĄĘŚĆŻŹÓŁ 🎨";
		String back = jdbc.execute((ConnectionCallback<String>) c -> {
			try (Statement s = c.createStatement()) {
				s.execute("CREATE TEMPORARY TABLE txt (v VARCHAR(100))");
			}
			try (PreparedStatement ps = c.prepareStatement("INSERT INTO txt VALUES (?)")) {
				ps.setString(1, text);
				ps.executeUpdate();
			}
			try (Statement s = c.createStatement(); ResultSet rs = s.executeQuery("SELECT v FROM txt")) {
				rs.next();
				return rs.getString(1);
			}
		});
		assertThat(back).isEqualTo(text);
	}
}

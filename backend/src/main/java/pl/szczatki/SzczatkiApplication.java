package pl.szczatki;

import java.util.TimeZone;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class SzczatkiApplication {

	public static void main(String[] args) {
		// db in utc
		TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
		SpringApplication.run(SzczatkiApplication.class, args);
	}

}

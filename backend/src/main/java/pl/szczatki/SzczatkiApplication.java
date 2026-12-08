package pl.szczatki;

import java.util.TimeZone;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class SzczatkiApplication {

	public static void main(String[] args) {
		// db in utc
		TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
		SpringApplication.run(SzczatkiApplication.class, args);
	}

}

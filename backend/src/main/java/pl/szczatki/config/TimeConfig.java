package pl.szczatki.config;

import java.time.Clock;
import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class TimeConfig {

	@Bean
	public ZoneId businessZone(@Value("${app.business-time-zone}") String zone) {
		return ZoneId.of(zone);
	}

	@Bean
	public Clock clock() {
		return Clock.systemUTC();
	}
}

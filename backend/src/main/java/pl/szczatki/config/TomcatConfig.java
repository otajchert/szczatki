package pl.szczatki.config;

import org.apache.catalina.valves.ErrorReportValve;
import org.springframework.boot.tomcat.servlet.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class TomcatConfig {

	// no tomcat version / html report on low level errors
	@Bean
	public WebServerFactoryCustomizer<TomcatServletWebServerFactory> hideServerInfo() {
		return factory -> factory.addContextCustomizers(context -> {
			ErrorReportValve valve = new ErrorReportValve();
			valve.setShowServerInfo(false);
			valve.setShowReport(false);
			context.getParent().getPipeline().addValve(valve);
		});
	}
}

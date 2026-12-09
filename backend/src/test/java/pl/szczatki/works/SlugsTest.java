package pl.szczatki.works;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class SlugsTest {

	@Test
	void polishLettersAreConverted() {
		assertEquals("czerwona-rzezba-z-lodzi", Slugs.of("Czerwona Rzeźba z Łodzi"));
		assertEquals("zab-cma-zolc-zdzblo-swieto-na", Slugs.of("Ząb ćma ŻÓŁĆ źdźbło ŚWIĘTO ŃA"));
	}

	@Test
	void anythingElseBecomesOneDash() {
		assertEquals("bez-tytulu-2024", Slugs.of("  „Bez tytułu” (2024)!! "));
		assertEquals("cafe-muller", Slugs.of("Café Müller"));
		assertEquals("praca", Slugs.of("!!!"));
		assertEquals(100, Slugs.of("a".repeat(150)).length());
	}
}

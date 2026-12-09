package pl.szczatki.works;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pl.szczatki.web.ApiException;

@RestController
@RequestMapping("/api/admin/types")
public class TypeController {

	public record TypeForm(String namePl, String nameEn) {
	}

	public record TypeView(Long id, String namePl, String nameEn, long workCount) {
	}

	private final WorkTypeRepository types;
	private final WorkRepository works;

	public TypeController(WorkTypeRepository types, WorkRepository works) {
		this.types = types;
		this.works = works;
	}

	@GetMapping
	public List<TypeView> list() {
		Map<Long, Long> counts = WorkService.counts(works.countPerType());
		return types.findAllSorted().stream().map(t -> view(t, counts.getOrDefault(t.getId(), 0L))).toList();
	}

	@PostMapping
	public ResponseEntity<TypeView> add(@RequestBody TypeForm form) {
		WorkType type = new WorkType();
		fill(type, form);
		return ResponseEntity.status(201).body(view(types.save(type), 0));
	}

	@PutMapping("/{id}")
	public TypeView edit(@PathVariable Long id, @RequestBody TypeForm form) {
		WorkType type = find(id);
		fill(type, form);
		types.save(type);
		return view(type, works.countByTypeId(id));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		WorkType type = find(id);
		if (works.existsByTypeId(id)) {
			throw new ApiException(409, "TYPE_IN_USE");
		}
		types.delete(type);
		return ResponseEntity.noContent().build();
	}

	private WorkType find(Long id) {
		return types.findById(id).orElseThrow(() -> new ApiException(404, "NOT_FOUND"));
	}

	private static void fill(WorkType type, TypeForm form) {
		String pl = WorkService.clean(form.namePl());
		String en = WorkService.clean(form.nameEn());
		if (pl == null && en == null || WorkService.tooLong(pl, 200) || WorkService.tooLong(en, 200)) {
			throw new ApiException(400, "VALIDATION", List.of("name"));
		}
		type.setNamePl(pl);
		type.setNameEn(en);
	}

	private static TypeView view(WorkType t, long workCount) {
		return new TypeView(t.getId(), t.getNamePl(), t.getNameEn(), workCount);
	}
}

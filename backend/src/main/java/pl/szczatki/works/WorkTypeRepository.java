package pl.szczatki.works;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface WorkTypeRepository extends JpaRepository<WorkType, Long> {

	@Query("select t from WorkType t order by coalesce(t.namePl, t.nameEn)")
	List<WorkType> findAllSorted();
}

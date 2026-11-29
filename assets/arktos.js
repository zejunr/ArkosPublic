// Progressive portfolio search. All projects remain readable without JavaScript.
const filters = document.querySelector('[data-project-filters]');
if (filters) {
  const search = filters.querySelector('input');
  const category = filters.querySelector('select');
  const projects = [...document.querySelectorAll('[data-project]')];
  const count = document.querySelector('[data-project-count]');
  const empty = document.querySelector('[data-project-empty]');
  const text = projects.map(project => project.textContent.toLocaleLowerCase());
  function filterProjects() {
    const terms = search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    projects.forEach((project, index) => {
      const matches = (!category.value || category.value === project.dataset.category) && terms.every(term => text[index].includes(term));
      project.hidden = !matches;
      if (matches) shown++;
    });
    count.textContent = `${shown} of ${projects.length} projects`;
    empty.hidden = shown > 0;
  }
  filters.hidden = false;
  filters.addEventListener('submit', event => event.preventDefault());
  filters.addEventListener('input', filterProjects);
  filters.addEventListener('reset', () => requestAnimationFrame(filterProjects));
}

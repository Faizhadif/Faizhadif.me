(() => {
    const form = document.getElementById('project-brief');
    const draft = document.getElementById('draft');
    const link = document.getElementById('open-draft');
    const destination = new URL(link.href);
    const fields = form.elements;

    function updateDraft() {
        const service = fields.service.value;
        const features = fields.features.value.trim();
        const budget = fields.budget.value.trim();
        const timeline = fields.timeline.value.trim();
        const message = [
            'Hi Faiz, I’d like to discuss a project.',
            service && 'Project type: ' + service,
            features && 'What I need: ' + features,
            budget && 'Budget: ' + budget,
            timeline && 'Timeline: ' + timeline
        ].filter(Boolean).join('\n');
        draft.textContent = message;
        destination.searchParams.set('text', message);
        link.href = destination.href;
    }

    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('input', updateDraft);
    window.addEventListener('pageshow', updateDraft);
    link.addEventListener('click', updateDraft);
    updateDraft();
    form.hidden = false;

    const modal = document.getElementById('featuredProject');
    document.getElementById('discuss-work').addEventListener('click', () => {
        const title = document.getElementById('featured-title').textContent;
        if (!fields.features.value.trim() || fields.features.value === fields.features.dataset.suggestion) {
            fields.features.value = 'I’m interested in a project similar to ' + title + '.';
            fields.features.dataset.suggestion = fields.features.value;
            updateDraft();
        }
        modal.querySelector('[data-modal-close]').click();
        requestAnimationFrame(() => fields.service.focus({preventScroll: true}));
    });
})();

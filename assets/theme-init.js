(() => {
    let theme = 'dark';
    try {
        const savedTheme = window.localStorage.getItem('faizhadif-theme');
        if (savedTheme === 'light' || savedTheme === 'dark') theme = savedTheme;
    } catch {
        // Dark remains the default when browser storage is unavailable.
    }
    document.documentElement.dataset.theme = theme;
})();

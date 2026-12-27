// Demonstrate the calculation locally using a rate supplied by the visitor.
document.addEventListener('modal:open', () => {
    const modal = document.querySelector('.modal-shell[aria-hidden="false"]');
    if (!modal || (modal.id !== 'proj1' && modal.dataset.project !== 'proj1')) return;
    if (modal.querySelector('.print-demo')) return;

    const demo = document.createElement('fieldset');
    demo.className = 'print-demo';
    demo.innerHTML = `
        <legend>Try a print calculation</legend>
        <p>Demo only. Use your own rate to see how the total changes.</p>
        <div>
            <label>Banner size
                <select name="size">
                    <option value="6">2 × 3 ft</option>
                    <option value="12">3 × 4 ft</option>
                    <option value="24">4 × 6 ft</option>
                </select>
            </label>
            <label>Quantity
                <input name="quantity" type="number" min="1" max="999" value="1" required>
            </label>
            <label>RM per sq ft
                <input name="rate" type="number" min="0.01" max="9999" step="0.01" placeholder="Your rate">
            </label>
        </div>
        <output id="print-total" aria-live="polite"></output>`;
    function calculate() {
        const {size, quantity, rate} = demo.elements;
        const output = demo.querySelector('output');
        for (const field of [quantity, rate]) {
            field.setAttribute('aria-invalid', String(!field.validity.valid));
            if (!field.validity.valid) field.setAttribute('aria-describedby', output.id);
            else field.removeAttribute('aria-describedby');
        }
        const area = Number(size.value) * quantity.valueAsNumber;
        if (!quantity.validity.valid) output.textContent = 'Enter a whole quantity from 1 to 999.';
        else if (!rate.validity.valid) output.textContent = 'Enter a rate from RM 0.01 to RM 9,999 with up to two decimal places.';
        else output.textContent = area + ' sq ft' + (rate.value ? ' at your rate = RM ' +
            (area * rate.valueAsNumber).toFixed(2) : ' in total');
    }
    demo.addEventListener('input', calculate);
    modal.querySelector('.modal-body img').after(demo);
    calculate();
});

import { PrioritizationView } from './prioritizationView.js';

document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('app');
  const prioritizationView = new PrioritizationView();
  prioritizationView.render(container);
});

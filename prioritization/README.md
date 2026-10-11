# KEEL Prioritization Module Integration

This package contains the standalone data-driven Prioritization engine and UI for the KEEL project.

## Included Files
- `prioritizationEngine.js`: Core deterministic scoring and ranking logic.
- `prioritizationView.js`: Interactive vanilla JS view class.
- `prioritizationEngine.test.js`: Minimal dependency-free test runner.
- `prioritization-style.css`: Scoped CSS styles safely namespaced under `.prio-*`.

## How to Integrate

1. **Copy the code**: 
   Place `prioritizationEngine.js`, `prioritizationView.js`, and `prioritizationEngine.test.js` into your project's `src/` directory.

2. **Add Styles without overwriting**:
   Append the contents of `prioritization-style.css` to the very bottom of your main `style.css` file. Because all classes are namespaced with `.prio-`, this will not break existing styles.

3. **Wire up to your UI Manager (`ui.js`)**:
   Import it at the top of your controller:
   ```javascript
   import { PrioritizationView } from './prioritizationView.js';
   ```
   
   Initialize the class instance:
   ```javascript
   this.prioritizationView = new PrioritizationView();
   ```

   When it's time to mount the view (e.g. when the user navigates to the prioritization worker):
   ```javascript
   const bodyContainer = document.createElement('div');
   // Mount it to your DOM container...
   
   this.prioritizationView.render(bodyContainer, {
     connectionState: this.connectionState, // pass your state
     uploadState: this.uploadState,
     worker: workerDataObject 
   });
   ```

4. **Verify Implementation**:
   Run the test runner to ensure the module is functioning correctly in your environment. It requires zero dependencies.
   ```bash
   node src/prioritizationEngine.test.js
   ```

// Visualizer Logic
const canvasContainer = document.getElementById('canvas-container');
const btnStart = document.getElementById('btn-start');
const btnNext = document.getElementById('btn-next');
const btnReset = document.getElementById('btn-reset');
const algoSelect = document.getElementById('algo-select');
const stepDescription = document.getElementById('step-description');

// Inputs
const inputData = document.getElementById('input-data');
const inputTarget = document.getElementById('input-target');
const inputIndex = document.getElementById('input-index');
const targetGroup = document.getElementById('input-target-group');
const indexGroup = document.getElementById('input-index-group');
const dataLabel = document.getElementById('input-data-label');
const targetLabel = document.getElementById('input-target-label');

let currentVisualizer = null;
let animController = null;

// Manual Step-by-Step Controller
class AnimationController {
    constructor() {
        this.isStopped = false;
        this.nextResolver = null;
    }
    
    async step() {
        if (this.isStopped) throw new Error("Stopped");
        btnNext.disabled = false;
        btnNext.classList.add('pulse');
        
        // Wait for user to click Next
        await new Promise(r => { this.nextResolver = r; });
        
        btnNext.disabled = true;
        btnNext.classList.remove('pulse');
        if (this.isStopped) throw new Error("Stopped");
    }
    
    next() {
        if (this.nextResolver) {
            this.nextResolver();
            this.nextResolver = null;
        }
    }
    
    stop() {
        this.isStopped = true;
        this.next();
    }
}

// Helpers
function getUserArray() {
    return inputData.value.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
}
function getUserString() {
    return inputData.value.trim();
}
function getUserTarget() {
    return parseInt(inputTarget.value) || 0;
}
function getUserIndex() {
    return parseInt(inputIndex.value) || 0;
}

// Initialize
function initVisualizer() {
    if (animController) animController.stop();
    animController = new AnimationController();
    
    canvasContainer.innerHTML = '';
    btnStart.disabled = false;
    btnNext.disabled = true;
    
    const type = algoSelect.value;
    
    // UI Toggles
    indexGroup.style.display = 'none';
    targetGroup.style.display = 'flex';
    dataLabel.textContent = "Input Data (comma separated numbers)";
    targetLabel.textContent = "Target / Value";

    if (type === 'array-insert') {
        indexGroup.style.display = 'flex';
    } else if (type === 'array-delete') {
        indexGroup.style.display = 'flex';
        targetGroup.style.display = 'none';
    } else if (type === 'array-reverse' || type === 'array-max' || type === 'sort-bubble' || type === 'sort-selection') {
        targetGroup.style.display = 'none';
    } else if (type === 'string-palindrome') {
        dataLabel.textContent = "Input String";
        targetGroup.style.display = 'none';
    } else if (type.startsWith('hash-')) {
        dataLabel.textContent = "Initial Set Values";
        targetLabel.textContent = "Target Value";
        targetGroup.style.display = 'flex'; // Target used for insert, search, delete
    }

    let arr = [];
    if (type === 'string-palindrome') {
        // Remove spaces and lowercase for proper palindrome check
        const rawStr = getUserString().toLowerCase().replace(/[^a-z0-9]/g, '');
        arr = rawStr ? rawStr.split('') : getUserString().split('');
    } else {
        arr = getUserArray();
    }

    if (arr.length === 0 && !type.startsWith('hash-')) {
        stepDescription.innerHTML = "<h3>Error</h3><p>Please enter valid input data.</p>";
        return;
    }

    // Map to classes
    switch(type) {
        case 'array-search': currentVisualizer = new LinearSearchVisualizer(canvasContainer, arr); break;
        case 'array-insert': currentVisualizer = new ArrayInsertVisualizer(canvasContainer, arr); break;
        case 'array-delete': currentVisualizer = new ArrayDeleteVisualizer(canvasContainer, arr); break;
        case 'array-reverse': currentVisualizer = new ArrayReverseVisualizer(canvasContainer, arr); break;
        case 'array-max': currentVisualizer = new ArrayMaxVisualizer(canvasContainer, arr); break;
        case 'sort-bubble': currentVisualizer = new BubbleSortVisualizer(canvasContainer, arr); break;
        case 'sort-selection': currentVisualizer = new SelectionSortVisualizer(canvasContainer, arr); break;
        case 'search-binary': 
            const sorted = [...arr].sort((a,b)=>a-b);
            currentVisualizer = new BinarySearchVisualizer(canvasContainer, sorted); 
            break;
        case 'string-palindrome': currentVisualizer = new PalindromeVisualizer(canvasContainer, arr); break;
        case 'hash-insert': currentVisualizer = new HashInsertVisualizer(canvasContainer, arr); break;
        case 'hash-search': currentVisualizer = new HashSearchVisualizer(canvasContainer, arr); break;
        case 'hash-delete': currentVisualizer = new HashDeleteVisualizer(canvasContainer, arr); break;
    }
}

// --- Base Class for Cells ---
class BaseCellVisualizer {
    constructor(container, arrayData) {
        this.container = container;
        this.array = arrayData;
        this.cells = [];
        this.pointers = {};
        this.render();
    }

    render() {
        this.container.innerHTML = '';
        this.wrap = document.createElement('div');
        this.wrap.className = 'array-container';
        
        this.array.forEach((val, idx) => {
            this.createCell(val, idx);
        });

        this.container.appendChild(this.wrap);
        stepDescription.innerHTML = "<h3>Notebook</h3><p>Data loaded. Click <strong>Start</strong> to begin execution!</p>";
    }

    createCell(val, idx) {
        const wrapper = document.createElement('div');
        wrapper.className = 'array-cell-wrapper';
        
        const cell = document.createElement('div');
        cell.className = 'array-cell';
        cell.textContent = val;
        
        const indexLabel = document.createElement('div');
        indexLabel.className = 'array-index';
        indexLabel.textContent = String(idx);
        
        wrapper.appendChild(cell);
        wrapper.appendChild(indexLabel);
        this.wrap.appendChild(wrapper);
        
        this.cells.push({ cell, wrapper, indexLabel });
        return { cell, wrapper, indexLabel };
    }

    createPointer(name, label) {
        const ptr = document.createElement('div');
        ptr.className = `pointer ${name}`;
        ptr.innerHTML = `<div class="pointer-arrow">↑</div><div>${label}</div>`;
        this.wrap.appendChild(ptr);
        this.pointers[name] = ptr;
        return ptr;
    }

    movePointer(name, index) {
        const ptr = this.pointers[name];
        if (!ptr || !this.cells[index]) return;
        const targetWrapper = this.cells[index].wrapper;
        ptr.style.left = `${targetWrapper.offsetLeft + targetWrapper.offsetWidth/2 - 10}px`;
    }
    
    removePointer(name) {
        if(this.pointers[name]) {
            this.pointers[name].remove();
            delete this.pointers[name];
        }
    }

    swapCells(idx1, idx2) {
        const temp = this.array[idx1];
        this.array[idx1] = this.array[idx2];
        this.array[idx2] = temp;
        this.cells[idx1].cell.textContent = this.array[idx1];
        this.cells[idx2].cell.textContent = this.array[idx2];
        
        // Visual animation pulse
        this.cells[idx1].cell.classList.remove('swap-anim');
        this.cells[idx2].cell.classList.remove('swap-anim');
        
        // Force reflow
        void this.cells[idx1].cell.offsetWidth;
        
        this.cells[idx1].cell.classList.add('swap-anim');
        this.cells[idx2].cell.classList.add('swap-anim');
        
        setTimeout(() => {
            if(this.cells[idx1]) this.cells[idx1].cell.classList.remove('swap-anim');
            if(this.cells[idx2]) this.cells[idx2].cell.classList.remove('swap-anim');
        }, 600);
    }

    reset() {
        this.cells = [];
        this.pointers = {};
        this.render();
    }
}

// --- 1. Linear Search ---
class LinearSearchVisualizer extends BaseCellVisualizer {
    async startAnimation() {
        const target = getUserTarget();
        stepDescription.innerHTML = `<h3>Linear Search</h3><p>Searching for target: <strong>${target}</strong>. We will check each element one by one.</p>`;
        this.createPointer('i', 'i');
        await animController.step();
        
        for (let i = 0; i < this.array.length; i++) {
            this.movePointer('i', i);
            this.cells[i].cell.classList.add('active');
            
            stepDescription.innerHTML = `<h3>Linear Search</h3><p>Step ${i+1}: Is arr[${i}] (${this.array[i]}) == ${target}?</p>`;
            await animController.step();
            
            if (this.array[i] === target) {
                this.cells[i].cell.classList.remove('active');
                this.cells[i].cell.classList.add('found');
                stepDescription.innerHTML = `<h3>Linear Search</h3><p>✅ Found target ${target} at index ${i}!<br><strong>Time Complexity:</strong> O(N).</p>`;
                return;
            }
            this.cells[i].cell.classList.remove('active');
            this.cells[i].cell.classList.add('dimmed');
        }
        stepDescription.innerHTML = "<h3>Linear Search</h3><p>❌ Target not found in the array.</p>";
    }
}

// --- 2. Insert Element ---
class ArrayInsertVisualizer extends BaseCellVisualizer {
    async startAnimation() {
        const valToInsert = getUserTarget();
        let insertIndex = getUserIndex();
        if (insertIndex < 0) insertIndex = 0;
        if (insertIndex > this.array.length) insertIndex = this.array.length;

        stepDescription.innerHTML = `<h3>Array Insert</h3>
            <p><strong>Goal:</strong> Insert <strong>${valToInsert}</strong> at index <strong>${insertIndex}</strong>.</p>
            <p>Unlike linked lists, arrays have fixed, continuous memory. To insert an element in the middle, we cannot just drop it in. We must shift elements to the right to make space.</p>`;
        await animController.step();

        // Pause 1: Creating a new box
        const newCellObj = this.createCell('', this.array.length);
        newCellObj.cell.style.borderStyle = 'dashed';
        this.array.push('');
        
        stepDescription.innerHTML = `<h3>Array Insert</h3>
            <p><strong>Step 1: Memory Expansion</strong></p>
            <p>We just allocated a new, empty box (dashed border) at the end of the array (index ${this.array.length - 1}). The array's length has increased by 1.</p>`;
        await animController.step();
        
        this.createPointer('j', 'j');

        for (let j = this.array.length - 2; j >= insertIndex; j--) {
            this.movePointer('j', j);
            this.cells[j].cell.classList.add('active');
            
            stepDescription.innerHTML = `<h3>Array Insert</h3>
                <p><strong>Step 2: Shifting Elements Right</strong></p>
                <p>We start from the back to avoid overwriting data! We are moving the element at <code>arr[${j}]</code> (${this.array[j]}) into the empty box at <code>arr[${j+1}]</code>.</p>`;
            await animController.step();
            
            this.array[j+1] = this.array[j];
            this.cells[j+1].cell.textContent = this.array[j];
            this.cells[j+1].cell.style.borderStyle = 'solid';
            
            this.cells[j].cell.textContent = '';
            this.cells[j].cell.style.borderStyle = 'dashed';
            this.cells[j].cell.classList.remove('active');
        }
        
        if (insertIndex === this.array.length - 1) {
            this.movePointer('j', insertIndex);
            stepDescription.innerHTML = `<h3>Array Insert</h3>
                <p><strong>Step 2: Shifting</strong></p>
                <p>Since you are inserting at the very end, we don't need to shift any elements! The empty box is already at index ${insertIndex}.</p>`;
            await animController.step();
        }
        
        stepDescription.innerHTML = `<h3>Array Insert</h3>
            <p><strong>Step 3: Insertion</strong></p>
            <p>The empty space has successfully been created at index ${insertIndex}. Now we insert our value <strong>${valToInsert}</strong> into <code>arr[${insertIndex}]</code>.</p>`;
        await animController.step();
        
        this.array[insertIndex] = valToInsert;
        this.cells[insertIndex].cell.textContent = valToInsert;
        this.cells[insertIndex].cell.style.borderStyle = 'solid';
        this.cells[insertIndex].cell.classList.add('found');
        
        this.removePointer('j');
        stepDescription.innerHTML = `<h3>Array Insert</h3>
            <p>✅ <strong>Insertion Complete!</strong></p>
            <p><strong>Time Complexity:</strong> O(N). In the worst case (inserting at index 0), we have to shift every single element in the array to the right!</p>`;
    }
}

// --- 3. Delete Element ---
class ArrayDeleteVisualizer extends BaseCellVisualizer {
    async startAnimation() {
        let delIndex = getUserIndex();
        if (delIndex < 0 || delIndex >= this.array.length) {
            stepDescription.innerHTML = `<h3>Error</h3><p>Invalid index to delete.</p>`;
            return;
        }

        stepDescription.innerHTML = `<h3>Array Delete</h3>
            <p><strong>Goal:</strong> Delete the element at index <strong>${delIndex}</strong>.</p>
            <p>Arrays have fixed, continuous memory. If we delete an element from the middle, it leaves a "hole". We must shift all elements to the left to fill that hole.</p>`;
        this.cells[delIndex].cell.classList.add('active');
        await animController.step();

        // Pause 1: Emptying the box
        this.cells[delIndex].cell.textContent = '';
        this.cells[delIndex].cell.style.borderStyle = 'dashed';
        this.cells[delIndex].cell.classList.remove('active');
        
        stepDescription.innerHTML = `<h3>Array Delete</h3>
            <p><strong>Step 1: Removing the Element</strong></p>
            <p>The element at index ${delIndex} has been removed. Notice the empty, dashed box? This is the "hole" we need to fill by shifting elements to the left.</p>`;
        await animController.step();
        
        this.createPointer('j', 'j');

        for (let j = delIndex + 1; j < this.array.length; j++) {
            this.movePointer('j', j);
            this.cells[j].cell.classList.add('active');
            
            stepDescription.innerHTML = `<h3>Array Delete</h3>
                <p><strong>Step 2: Shifting Elements Left</strong></p>
                <p>We move the element at <code>arr[${j}]</code> (${this.array[j]}) one step to the left, into <code>arr[${j-1}]</code>.</p>`;
            await animController.step();
            
            this.array[j-1] = this.array[j];
            this.cells[j-1].cell.textContent = this.array[j];
            this.cells[j-1].cell.style.borderStyle = 'solid';
            
            this.cells[j].cell.textContent = '';
            this.cells[j].cell.style.borderStyle = 'dashed';
            this.cells[j].cell.classList.remove('active');
        }
        
        stepDescription.innerHTML = `<h3>Array Delete</h3>
            <p><strong>Step 3: Truncate Array</strong></p>
            <p>All elements have been shifted. The last box is now empty and can be discarded, reducing the array size by 1.</p>`;
        await animController.step();
        
        this.cells[this.array.length - 1].wrapper.remove(); // Remove last empty cell visually
        this.array.pop();
        
        this.removePointer('j');
        stepDescription.innerHTML = `<h3>Array Delete</h3>
            <p>✅ <strong>Deletion Complete!</strong></p>
            <p><strong>Time Complexity:</strong> O(N). In the worst case (deleting at index 0), we must shift every single element to the left.</p>`;
    }
}

// --- 4. Reverse Array ---
class ArrayReverseVisualizer extends BaseCellVisualizer {
    async startAnimation() {
        let left = 0;
        let right = this.array.length - 1;
        
        stepDescription.innerHTML = `<h3>Reverse Array</h3><p>We use Two Pointers (left and right) to swap elements until they meet in the middle.</p>`;
        this.createPointer('lo', 'left');
        this.createPointer('hi', 'right');
        await animController.step();
        
        while (left < right) {
            this.movePointer('lo', left);
            this.movePointer('hi', right);
            this.cells[left].cell.classList.add('active');
            this.cells[right].cell.classList.add('active');
            
            stepDescription.innerHTML = `<h3>Reverse Array</h3><p>Swapping arr[${left}] (${this.array[left]}) and arr[${right}] (${this.array[right]}).</p>`;
            await animController.step();
            
            this.swapCells(left, right);
            
            this.cells[left].cell.classList.remove('active');
            this.cells[right].cell.classList.remove('active');
            this.cells[left].cell.classList.add('found');
            this.cells[right].cell.classList.add('found');
            
            left++;
            right--;
        }
        
        if (left === right) this.cells[left].cell.classList.add('found');
        stepDescription.innerHTML = `<h3>Reverse Array</h3><p>✅ Array Reversed!<br><strong>Time Complexity:</strong> O(N/2) = O(N).</p>`;
    }
}

// --- 5. Find Max ---
class ArrayMaxVisualizer extends BaseCellVisualizer {
    async startAnimation() {
        let maxVal = this.array[0];
        let maxIdx = 0;
        
        stepDescription.innerHTML = `<h3>Find Max Element</h3><p>Initialize max = arr[0] = <strong>${maxVal}</strong>.</p>`;
        this.createPointer('i', 'i');
        this.cells[0].cell.classList.add('found');
        await animController.step();
        
        for (let i = 1; i < this.array.length; i++) {
            this.movePointer('i', i);
            this.cells[i].cell.classList.add('active');
            
            stepDescription.innerHTML = `<h3>Find Max</h3><p>Is arr[${i}] (${this.array[i]}) > current max (${maxVal})?</p>`;
            await animController.step();
            
            if (this.array[i] > maxVal) {
                this.cells[maxIdx].cell.classList.remove('found');
                maxVal = this.array[i];
                maxIdx = i;
                this.cells[i].cell.classList.add('found');
                stepDescription.innerHTML = `<h3>Find Max</h3><p>Yes! New max is <strong>${maxVal}</strong> at index ${i}.</p>`;
                await animController.step();
            }
            this.cells[i].cell.classList.remove('active');
        }
        stepDescription.innerHTML = `<h3>Find Max</h3><p>✅ Traversal complete! Max element is <strong>${maxVal}</strong>.<br><strong>Time Complexity:</strong> O(N).</p>`;
    }
}

// --- 6. Bubble Sort ---
class BubbleSortVisualizer extends BaseCellVisualizer {
    async startAnimation() {
        stepDescription.innerHTML = `<h3>Bubble Sort</h3><p>We repeatedly step through the list, compare adjacent elements and swap them if they are in the wrong order.</p>`;
        this.createPointer('lo', 'j');
        this.createPointer('hi', 'j+1');
        await animController.step();

        let n = this.array.length;
        for (let i = 0; i < n - 1; i++) {
            for (let j = 0; j < n - i - 1; j++) {
                this.movePointer('lo', j);
                this.movePointer('hi', j+1);
                this.cells[j].cell.classList.add('active');
                this.cells[j+1].cell.classList.add('active');
                
                stepDescription.innerHTML = `<h3>Bubble Sort</h3><p>Comparing arr[${j}] (${this.array[j]}) and arr[${j+1}] (${this.array[j+1]}).</p>`;
                await animController.step();
                
                if (this.array[j] > this.array[j+1]) {
                    stepDescription.innerHTML = `<h3>Bubble Sort</h3><p>${this.array[j]} > ${this.array[j+1]}. Swapping them!</p>`;
                    this.swapCells(j, j+1);
                    await animController.step();
                }
                this.cells[j].cell.classList.remove('active');
                this.cells[j+1].cell.classList.remove('active');
            }
            this.cells[n - i - 1].cell.classList.add('found'); // Sorted part
        }
        this.cells[0].cell.classList.add('found');
        stepDescription.innerHTML = `<h3>Bubble Sort</h3><p>✅ Array is Sorted!<br><strong>Time Complexity:</strong> O(N²).</p>`;
    }
}

// --- 7. Selection Sort ---
class SelectionSortVisualizer extends BaseCellVisualizer {
    async startAnimation() {
        stepDescription.innerHTML = `<h3>Selection Sort</h3><p>Find the minimum element in the unsorted part and swap it with the first unsorted element.</p>`;
        this.createPointer('i', 'i');
        this.createPointer('lo', 'min');
        this.createPointer('hi', 'j');
        await animController.step();

        let n = this.array.length;
        for (let i = 0; i < n - 1; i++) {
            let minIdx = i;
            this.movePointer('i', i);
            this.movePointer('lo', minIdx);
            
            for (let j = i + 1; j < n; j++) {
                this.movePointer('hi', j);
                this.cells[j].cell.classList.add('active');
                
                stepDescription.innerHTML = `<h3>Selection Sort</h3><p>Is arr[${j}] (${this.array[j]}) < arr[min] (${this.array[minIdx]})?</p>`;
                await animController.step();
                
                if (this.array[j] < this.array[minIdx]) {
                    this.cells[minIdx].cell.classList.remove('active');
                    minIdx = j;
                    this.movePointer('lo', minIdx);
                    stepDescription.innerHTML = `<h3>Selection Sort</h3><p>New minimum found at index ${minIdx} (${this.array[minIdx]}).</p>`;
                    await animController.step();
                }
                this.cells[j].cell.classList.remove('active');
            }
            
            stepDescription.innerHTML = `<h3>Selection Sort</h3><p>Swapping minimum (${this.array[minIdx]}) with first unsorted (${this.array[i]}).</p>`;
            this.swapCells(i, minIdx);
            this.cells[i].cell.classList.add('found');
            await animController.step();
        }
        this.cells[n-1].cell.classList.add('found');
        stepDescription.innerHTML = `<h3>Selection Sort</h3><p>✅ Array is Sorted!<br><strong>Time Complexity:</strong> O(N²).</p>`;
    }
}

// --- 8. Binary Search ---
class BinarySearchVisualizer extends BaseCellVisualizer {
    async startAnimation() {
        const target = getUserTarget();
        let lo = 0;
        let hi = this.array.length - 1;
        
        this.createPointer('lo', 'lo');
        this.createPointer('hi', 'hi');
        this.createPointer('mid', 'mid');
        
        stepDescription.innerHTML = `<h3>Binary Search</h3><p>Array must be sorted! Searching for <strong>${target}</strong>.<br>Initial space: [${lo}, ${hi}]</p>`;
        await animController.step();
        
        while (lo <= hi) {
            this.movePointer('lo', lo);
            this.movePointer('hi', hi);
            
            let mid = Math.floor((lo + hi) / 2);
            this.movePointer('mid', mid);
            
            this.cells.forEach((c, i) => {
                if(i >= lo && i <= hi) c.cell.classList.remove('dimmed');
                else c.cell.classList.add('dimmed');
            });
            
            this.cells[mid].cell.classList.add('active');
            
            stepDescription.innerHTML = `<h3>Binary Search</h3><p>mid = Math.floor((${lo} + ${hi}) / 2) = <strong>${mid}</strong>.<br>Checking if arr[${mid}] (${this.array[mid]}) == ${target}?</p>`;
            await animController.step();
            
            if (this.array[mid] === target) {
                this.cells[mid].cell.classList.remove('active');
                this.cells[mid].cell.classList.add('found');
                stepDescription.innerHTML = `<h3>Binary Search</h3><p>✅ Target ${target} found at index ${mid}!<br><strong>Time Complexity:</strong> O(log N).</p>`;
                return;
            } else if (this.array[mid] < target) {
                stepDescription.innerHTML = `<h3>Binary Search</h3><p>${this.array[mid]} < ${target}.<br>Target must be on the right. <strong>lo becomes ${mid + 1}</strong>.</p>`;
                lo = mid + 1;
            } else {
                stepDescription.innerHTML = `<h3>Binary Search</h3><p>${this.array[mid]} > ${target}.<br>Target must be on the left. <strong>hi becomes ${mid - 1}</strong>.</p>`;
                hi = mid - 1;
            }
            
            this.cells[mid].cell.classList.remove('active');
            await animController.step();
        }
        stepDescription.innerHTML = "<h3>Binary Search</h3><p>❌ Target not found.</p>";
    }
}

// --- 9. Palindrome Check ---
class PalindromeVisualizer extends BaseCellVisualizer {
    async startAnimation() {
        let left = 0;
        let right = this.array.length - 1;
        
        stepDescription.innerHTML = `<h3>Palindrome Check</h3><p>Checking if the string is the same forwards and backwards using Two Pointers.</p>`;
        this.createPointer('lo', 'left');
        this.createPointer('hi', 'right');
        await animController.step();
        
        while (left < right) {
            this.movePointer('lo', left);
            this.movePointer('hi', right);
            this.cells[left].cell.classList.add('active');
            this.cells[right].cell.classList.add('active');
            
            stepDescription.innerHTML = `<h3>Palindrome Check</h3><p>Comparing arr[${left}] ('${this.array[left]}') == arr[${right}] ('${this.array[right]}')?</p>`;
            await animController.step();
            
            if (this.array[left] !== this.array[right]) {
                this.cells[left].cell.classList.add('dimmed');
                this.cells[right].cell.classList.add('dimmed');
                stepDescription.innerHTML = `<h3>Palindrome Check</h3><p>❌ Mismatch found! '${this.array[left]}' != '${this.array[right]}'.<br><strong>Not a Palindrome!</strong></p>`;
                return;
            }
            
            this.cells[left].cell.classList.remove('active');
            this.cells[right].cell.classList.remove('active');
            this.cells[left].cell.classList.add('found');
            this.cells[right].cell.classList.add('found');
            
            left++;
            right--;
        }
        
        if (left === right) this.cells[left].cell.classList.add('found');
        stepDescription.innerHTML = `<h3>Palindrome Check</h3><p>✅ All characters matched!<br><strong>It is a Palindrome!</strong> Time: O(N).</p>`;
    }
}

// --- 10. Base Hash Set Visualizer ---
class BaseHashSetVisualizer {
    constructor(container, initialArr) {
        this.container = container;
        // Initialize set with unique values from input
        this.elements = new Set(initialArr);
        this.render();
    }

    render() {
        this.container.innerHTML = `
            <div style="display:flex; flex-direction:column; align-items:center; gap:30px; width:100%;">
                <div id="incoming-element" style="opacity:0; transform:translateY(-50px); font-size:1.5rem; font-weight:bold; padding:10px 20px; background:var(--primary); color:white; border-radius:var(--radius-md); transition:all 0.5s ease;">
                    Target
                </div>
                <div style="position:relative; width:300px; min-height:200px; padding:20px; border:3px solid var(--border); border-top:none; border-radius:0 0 var(--radius-lg) var(--radius-lg); background:rgba(30,41,59,0.5);">
                    <div style="position:absolute; top:-15px; left:50%; transform:translateX(-50%); background:var(--bg-pane); padding:0 10px; color:var(--text-muted); font-weight:bold;">HASH SET</div>
                    <div id="set-bucket" style="display:flex; flex-wrap:wrap; gap:15px; justify-content:center; align-items:center; height:100%;">
                        ${Array.from(this.elements).map(e => `<div id="hash-el-${e}" class="hash-element" style="background:var(--accent); color:white; padding:10px; border-radius:50%; width:50px; height:50px; display:flex; align-items:center; justify-content:center; font-weight:bold; box-shadow:var(--shadow-glow); transition: all 0.3s ease;">${e}</div>`).join('')}
                    </div>
                </div>
            </div>
        `;
        stepDescription.innerHTML = "<h3>Notebook</h3><p>Data loaded. Click <strong>Start</strong> to begin execution!</p>";
    }
}

// --- 10a. Hash Set Insert ---
class HashInsertVisualizer extends BaseHashSetVisualizer {
    async startAnimation() {
        const target = getUserTarget();
        const incomingEl = document.getElementById('incoming-element');
        
        stepDescription.innerHTML = `<h3>Hash Set Insert</h3>
            <p><strong>Goal:</strong> Insert <strong>${target}</strong> into the Hash Set.</p>
            <p>The set currently contains: [${Array.from(this.elements).join(', ')}]. Let's hash the target and check if it exists.</p>`;
        await animController.step();
        
        incomingEl.textContent = target;
        incomingEl.style.opacity = '1';
        incomingEl.style.transform = 'translateY(0)';
        incomingEl.style.background = 'var(--primary)';
        
        stepDescription.innerHTML = `<h3>Hash Set Insert</h3><p><strong>Step 1: Hash & Lookup</strong></p><p>Looking up <strong>${target}</strong> in the set (O(1) time complexity).</p>`;
        await animController.step();
        
        if (this.elements.has(target)) {
            incomingEl.style.background = 'var(--danger)';
            incomingEl.style.transform = 'translateY(-20px) scale(1.1)';
            
            const existingEl = document.getElementById(`hash-el-${target}`);
            existingEl.style.boxShadow = '0 0 15px var(--danger)';
            
            stepDescription.innerHTML = `<h3>Hash Set Insert</h3>
                <p><strong>Step 2: Rejection</strong></p>
                <p><strong>${target}</strong> already exists in the set! Hash Sets do not allow duplicates. Insertion rejected.</p>`;
            await animController.step();
        } else {
            incomingEl.style.background = 'var(--success)';
            incomingEl.style.transform = 'translateY(50px)';
            
            stepDescription.innerHTML = `<h3>Hash Set Insert</h3>
                <p><strong>Step 2: Insertion</strong></p>
                <p><strong>${target}</strong> is unique. Adding it to the bucket.</p>`;
            await animController.step();
            
            this.elements.add(target);
            this.render(); 
        }
        
        incomingEl.style.opacity = '0';
        stepDescription.innerHTML += `<p>✅ <strong>Operation Complete.</strong></p>`;
    }
}

// --- 10b. Hash Set Search ---
class HashSearchVisualizer extends BaseHashSetVisualizer {
    async startAnimation() {
        const target = getUserTarget();
        const incomingEl = document.getElementById('incoming-element');
        
        stepDescription.innerHTML = `<h3>Hash Set Search</h3>
            <p><strong>Goal:</strong> Search for <strong>${target}</strong> in the Hash Set.</p>
            <p>Unlike arrays where we must search element by element (O(N)), a Hash Set can jump directly to the element using its hash (O(1)).</p>`;
        await animController.step();
        
        incomingEl.textContent = target;
        incomingEl.style.opacity = '1';
        incomingEl.style.transform = 'translateY(0)';
        
        stepDescription.innerHTML = `<h3>Hash Set Search</h3><p><strong>Step 1: Computing Hash</strong></p><p>Looking directly in the bucket for <strong>${target}</strong>.</p>`;
        await animController.step();
        
        if (this.elements.has(target)) {
            incomingEl.style.background = 'var(--success)';
            const existingEl = document.getElementById(`hash-el-${target}`);
            existingEl.style.transform = 'scale(1.2)';
            existingEl.style.boxShadow = '0 0 20px var(--success)';
            existingEl.style.background = 'var(--success)';
            
            stepDescription.innerHTML = `<h3>Hash Set Search</h3>
                <p>✅ <strong>Found!</strong></p>
                <p><strong>${target}</strong> exists in the set. Time Complexity: O(1).</p>`;
        } else {
            incomingEl.style.background = 'var(--danger)';
            
            stepDescription.innerHTML = `<h3>Hash Set Search</h3>
                <p>❌ <strong>Not Found!</strong></p>
                <p><strong>${target}</strong> does not exist in the set. Time Complexity: O(1).</p>`;
        }
        await animController.step();
    }
}

// --- 10c. Hash Set Delete ---
class HashDeleteVisualizer extends BaseHashSetVisualizer {
    async startAnimation() {
        const target = getUserTarget();
        const incomingEl = document.getElementById('incoming-element');
        
        stepDescription.innerHTML = `<h3>Hash Set Delete</h3>
            <p><strong>Goal:</strong> Delete <strong>${target}</strong> from the Hash Set.</p>
            <p>Unlike arrays, we do not need to shift elements after deletion. We just remove the item from the bucket.</p>`;
        await animController.step();
        
        incomingEl.textContent = target;
        incomingEl.style.opacity = '1';
        incomingEl.style.transform = 'translateY(0)';
        
        stepDescription.innerHTML = `<h3>Hash Set Delete</h3><p><strong>Step 1: Lookup</strong></p><p>First, we must check if <strong>${target}</strong> actually exists.</p>`;
        await animController.step();
        
        if (this.elements.has(target)) {
            const existingEl = document.getElementById(`hash-el-${target}`);
            existingEl.style.transform = 'scale(1.2)';
            existingEl.style.background = 'var(--danger)';
            
            stepDescription.innerHTML = `<h3>Hash Set Delete</h3>
                <p><strong>Step 2: Removal</strong></p>
                <p>Target found! Removing it from the set.</p>`;
            await animController.step();
            
            this.elements.delete(target);
            this.render();
            
            stepDescription.innerHTML = `<h3>Hash Set Delete</h3>
                <p>✅ <strong>Deletion Complete.</strong></p>
                <p>Element removed successfully in O(1) time.</p>`;
        } else {
            incomingEl.style.background = 'var(--danger)';
            stepDescription.innerHTML = `<h3>Hash Set Delete</h3>
                <p>❌ <strong>Deletion Failed.</strong></p>
                <p><strong>${target}</strong> was not found in the set, so there is nothing to delete.</p>`;
        }
        await animController.step();
    }
}

// Event Listeners
algoSelect.addEventListener('change', () => {
    initVisualizer();
    updateTheoryContent();
});
inputData.addEventListener('change', initVisualizer);

btnStart.addEventListener('click', async () => {
    if (currentVisualizer) {
        btnStart.disabled = true;
        try {
            await currentVisualizer.startAnimation();
        } catch(e) {
            console.log("Animation Interrupted");
        }
        btnStart.disabled = false;
        btnNext.disabled = true;
        btnNext.classList.remove('pulse');
    }
});

btnNext.addEventListener('click', () => {
    if (animController) {
        animController.next();
    }
});

btnReset.addEventListener('click', () => {
    initVisualizer();
});

// Tab Logic
const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanes = document.querySelectorAll('.tab-pane');

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        tabPanes.forEach(p => p.classList.remove('active'));
        
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.add('active');
    });
});

// Theory Content Dictionary
const theoryData = {
    'array-search': `
## Linear Search
Linear search is the simplest search algorithm. It traverses the array sequentially from the first element to the last element.

### Logic
1. Start from the leftmost element of \`arr[]\` and one by one compare the target element with each element of \`arr[]\`.
2. If the element matches the target, return the index.
3. If all elements have been checked and no match is found, return -1.

### Time & Space Complexity
- **Time Complexity:** $O(N)$ - in the worst case, we check every single element.
- **Space Complexity:** $O(1)$ - no extra space is needed.

### Code Snippets

**JavaScript**
\`\`\`javascript
function linearSearch(arr, target) {
    for (let i = 0; i < arr.length; i++) {
        if (arr[i] === target) return i;
    }
    return -1;
}
\`\`\`

**C++**
\`\`\`cpp
int linearSearch(vector<int>& arr, int target) {
    for (int i = 0; i < arr.size(); i++) {
        if (arr[i] == target) return i;
    }
    return -1;
}
\`\`\`
    `,
    'array-insert': `
## Array Insert (Middle)
Unlike Linked Lists, Arrays allocate memory in contiguous blocks. Inserting an element anywhere other than the very end requires shifting elements.

### Logic
1. Ensure the array has enough capacity to hold one more element.
2. Start from the end of the array and shift elements one position to the right until you reach the desired insertion index.
3. Place the new element at the insertion index.

### Time & Space Complexity
- **Time Complexity:** $O(N)$ - in the worst case (inserting at index 0), every element must be shifted right.
- **Space Complexity:** $O(1)$ - performed in-place.

### Code Snippets

**JavaScript**
\`\`\`javascript
function insertElement(arr, target, index) {
    arr.push(0); // expand size
    for(let i = arr.length - 2; i >= index; i--) {
        arr[i+1] = arr[i]; // shift right
    }
    arr[index] = target;
}
\`\`\`

**C++**
\`\`\`cpp
void insertElement(vector<int>& arr, int target, int index) {
    arr.push_back(0); // expand size
    for(int i = arr.size() - 2; i >= index; i--) {
        arr[i+1] = arr[i]; // shift right
    }
    arr[index] = target;
}
\`\`\`
    `,
    'array-delete': `
## Array Delete (Middle)
When you delete an element from an array, it creates an empty "hole" in the continuous memory block. You must fill it to keep the array contiguous.

### Logic
1. Find the element/index you want to delete.
2. Starting from the element immediately to the right of the hole, shift all elements one position to the left.
3. Decrease the size of the array by 1.

### Time & Space Complexity
- **Time Complexity:** $O(N)$ - in the worst case (deleting index 0), every remaining element must shift left.
- **Space Complexity:** $O(1)$ - performed in-place.

### Code Snippets

**JavaScript**
\`\`\`javascript
function deleteElement(arr, index) {
    for(let i = index + 1; i < arr.length; i++) {
        arr[i-1] = arr[i]; // shift left
    }
    arr.pop(); // reduce size
}
\`\`\`

**C++**
\`\`\`cpp
void deleteElement(vector<int>& arr, int index) {
    for(int i = index + 1; i < arr.size(); i++) {
        arr[i-1] = arr[i]; // shift left
    }
    arr.pop_back(); // reduce size
}
\`\`\`
    `,
    'array-reverse': `
## Array Reverse (Two Pointers)
The Two Pointers technique is a highly efficient way to reverse an array in-place without needing a second "copy" array.

### Logic
1. Place a pointer \`left\` at index 0, and \`right\` at the last index.
2. Swap the elements at \`left\` and \`right\`.
3. Increment \`left\` and decrement \`right\`.
4. Repeat until \`left >= right\`.

### Time & Space Complexity
- **Time Complexity:** $O(N)$ - specifically $N/2$ swaps, which simplifies to $O(N)$.
- **Space Complexity:** $O(1)$ - in-place swap.

### Code Snippets

**JavaScript**
\`\`\`javascript
function reverseArray(arr) {
    let left = 0, right = arr.length - 1;
    while(left < right) {
        let temp = arr[left];
        arr[left] = arr[right];
        arr[right] = temp;
        left++;
        right--;
    }
}
\`\`\`

**C++**
\`\`\`cpp
void reverseArray(vector<int>& arr) {
    int left = 0, right = arr.size() - 1;
    while(left < right) {
        swap(arr[left], arr[right]);
        left++;
        right--;
    }
}
\`\`\`
    `,
    'array-max': `
## Find Max Element
To find the maximum (or minimum) element, we must look at every single element at least once.

### Logic
1. Assume the first element is the maximum: \`max = arr[0]\`.
2. Iterate through the rest of the array.
3. If you find an element strictly greater than \`max\`, update \`max\`.

### Time & Space Complexity
- **Time Complexity:** $O(N)$ - we traverse the array exactly once.
- **Space Complexity:** $O(1)$ - we only use a single variable to track the max.

### Code Snippets

**JavaScript**
\`\`\`javascript
function findMax(arr) {
    let max = arr[0];
    for (let i = 1; i < arr.length; i++) {
        if (arr[i] > max) max = arr[i];
    }
    return max;
}
\`\`\`

**C++**
\`\`\`cpp
int findMax(vector<int>& arr) {
    int max_val = arr[0];
    for (int i = 1; i < arr.size(); i++) {
        if (arr[i] > max_val) max_val = arr[i];
    }
    return max_val;
}
\`\`\`
    `,
    'sort-bubble': `
## Bubble Sort
Bubble Sort is a simple sorting algorithm that repeatedly steps through the list, compares adjacent elements, and swaps them if they are in the wrong order.

### Logic
1. Traverse from \`0\` to \`N-1\`.
2. For each element, compare it with the next element.
3. If \`arr[j] > arr[j+1]\`, swap them. 
4. The largest element "bubbles" up to the end of the array.
5. Repeat \`N-1\` times.

### Time & Space Complexity
- **Time Complexity:** $O(N^2)$ - nested loops.
- **Space Complexity:** $O(1)$ - in-place.

### Code Snippets

**JavaScript**
\`\`\`javascript
function bubbleSort(arr) {
    let n = arr.length;
    for (let i = 0; i < n - 1; i++) {
        for (let j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j+1]) {
                let temp = arr[j];
                arr[j] = arr[j+1];
                arr[j+1] = temp;
            }
        }
    }
}
\`\`\`

**C++**
\`\`\`cpp
void bubbleSort(vector<int>& arr) {
    int n = arr.size();
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j+1]) {
                swap(arr[j], arr[j+1]);
            }
        }
    }
}
\`\`\`
    `,
    'sort-selection': `
## Selection Sort
Selection sort divides the array into a sorted and an unsorted region. It repeatedly selects the smallest element from the unsorted region and swaps it to the front.

### Logic
1. Traverse the array from \`i = 0\` to \`N-1\`.
2. Find the index of the minimum element in the subarray from \`i\` to \`N-1\`.
3. Swap that minimum element with the element at index \`i\`.
4. The sorted region grows by 1.

### Time & Space Complexity
- **Time Complexity:** $O(N^2)$ - finding the minimum takes $O(N)$, done $N$ times.
- **Space Complexity:** $O(1)$ - in-place.

### Code Snippets

**JavaScript**
\`\`\`javascript
function selectionSort(arr) {
    let n = arr.length;
    for (let i = 0; i < n - 1; i++) {
        let minIdx = i;
        for (let j = i + 1; j < n; j++) {
            if (arr[j] < arr[minIdx]) minIdx = j;
        }
        let temp = arr[i];
        arr[i] = arr[minIdx];
        arr[minIdx] = temp;
    }
}
\`\`\`

**C++**
\`\`\`cpp
void selectionSort(vector<int>& arr) {
    int n = arr.size();
    for (int i = 0; i < n - 1; i++) {
        int minIdx = i;
        for (int j = i + 1; j < n; j++) {
            if (arr[j] < arr[minIdx]) minIdx = j;
        }
        swap(arr[i], arr[minIdx]);
    }
}
\`\`\`
    `,
    'search-binary': `
## Binary Search
Binary search is an extremely fast algorithm for finding an item in a **sorted array**. It works by repeatedly dividing the search space in half.

### Logic
1. Start with \`lo = 0\` and \`hi = N - 1\`.
2. Calculate \`mid = (lo + hi) / 2\`.
3. If \`arr[mid] == target\`, you found it!
4. If \`arr[mid] < target\`, the target must be on the right. Set \`lo = mid + 1\`.
5. If \`arr[mid] > target\`, the target must be on the left. Set \`hi = mid - 1\`.

### Time & Space Complexity
- **Time Complexity:** $O(\\log N)$ - the search space halves every step.
- **Space Complexity:** $O(1)$ - iterative approach uses constant space.

### Code Snippets

**JavaScript**
\`\`\`javascript
function binarySearch(arr, target) {
    let lo = 0, hi = arr.length - 1;
    while (lo <= hi) {
        let mid = Math.floor((lo + hi) / 2);
        if (arr[mid] === target) return mid;
        else if (arr[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}
\`\`\`

**C++**
\`\`\`cpp
int binarySearch(vector<int>& arr, int target) {
    int lo = 0, hi = arr.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (arr[mid] == target) return mid;
        else if (arr[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}
\`\`\`
    `,
    'string-palindrome': `
## Palindrome Check
A palindrome is a string that reads the same forwards and backwards (e.g., "racecar"). We can check this efficiently using Two Pointers.

### Logic
1. Place \`left\` at the first character and \`right\` at the last character.
2. Compare the characters. If they do not match, it is NOT a palindrome.
3. If they match, move pointers inward (\`left++\`, \`right--\`).
4. If pointers cross without a mismatch, it IS a palindrome.

### Time & Space Complexity
- **Time Complexity:** $O(N)$ - we check at most $N/2$ pairs.
- **Space Complexity:** $O(1)$.

### Code Snippets

**JavaScript**
\`\`\`javascript
function isPalindrome(str) {
    let left = 0, right = str.length - 1;
    while (left < right) {
        if (str[left] !== str[right]) return false;
        left++;
        right--;
    }
    return true;
}
\`\`\`

**C++**
\`\`\`cpp
bool isPalindrome(string str) {
    int left = 0, right = str.length() - 1;
    while (left < right) {
        if (str[left] != str[right]) return false;
        left++;
        right--;
    }
    return true;
}
\`\`\`
    `,
    'hash-insert': `
## Hash Set: Insert
A Hash Set stores unique elements. When inserting, it first computes the hash of the target to find the correct "bucket". If the bucket already contains the element, the insertion is rejected. Otherwise, it is added.

### Logic
1. Compute the hash code of the target value.
2. Jump directly to the corresponding bucket.
3. If the element exists, reject it (Hash Sets do not allow duplicates).
4. If it does not exist, insert it into the bucket.

### Time & Space Complexity
- **Time Complexity:** $O(1)$ average case.
- **Space Complexity:** $O(1)$ for the operation itself.

### Code Snippets

**JavaScript**
\`\`\`javascript
const mySet = new Set([1, 2, 3]);

function insertIntoSet(set, target) {
    if (set.has(target)) {
        console.log("Element already exists!");
        return false;
    }
    set.add(target);
    return true;
}
\`\`\`

**C++**
\`\`\`cpp
#include <unordered_set>
using namespace std;

bool insertIntoSet(unordered_set<int>& mySet, int target) {
    // insert() returns a pair where the second element is a boolean indicating success
    auto result = mySet.insert(target);
    if (!result.second) {
        // Element already existed
        return false;
    }
    return true;
}
\`\`\`
    `,
    'hash-search': `
## Hash Set: Search
Searching in a Hash Set is incredibly fast because it does not need to check every element. It uses a hash function to jump directly to where the element *should* be.

### Logic
1. Compute the hash code of the target value.
2. Jump directly to the corresponding bucket.
3. Check if the element is inside that bucket.

### Time & Space Complexity
- **Time Complexity:** $O(1)$ average case. This is vastly superior to an Array's $O(N)$ linear search.
- **Space Complexity:** $O(1)$.

### Code Snippets

**JavaScript**
\`\`\`javascript
const mySet = new Set([10, 20, 30]);

function searchSet(set, target) {
    // The .has() method checks for existence in O(1) time
    return set.has(target);
}
\`\`\`

**C++**
\`\`\`cpp
#include <unordered_set>
using namespace std;

bool searchSet(unordered_set<int>& mySet, int target) {
    // find() returns an iterator. If it equals end(), it's not found.
    if (mySet.find(target) != mySet.end()) {
        return true; // Found
    }
    return false; // Not found
}
\`\`\`
    `,
    'hash-delete': `
## Hash Set: Delete
Deleting an element from a Hash Set is simple and fast. Unlike an array, we do not need to "shift" any elements after removing one. We simply compute the hash, find the bucket, and remove the item.

### Logic
1. Compute the hash code of the target value.
2. Go to the bucket.
3. If the element exists, remove it.
4. If it doesn't exist, do nothing.

### Time & Space Complexity
- **Time Complexity:** $O(1)$ average case.
- **Space Complexity:** $O(1)$.

### Code Snippets

**JavaScript**
\`\`\`javascript
const mySet = new Set([5, 15, 25]);

function deleteFromSet(set, target) {
    // .delete() returns true if the element existed and was removed
    return set.delete(target);
}
\`\`\`

**C++**
\`\`\`cpp
#include <unordered_set>
using namespace std;

bool deleteFromSet(unordered_set<int>& mySet, int target) {
    // erase() returns the number of elements removed (1 or 0)
    return mySet.erase(target) > 0;
}
\`\`\`
    `
};

function updateTheoryContent() {
    const type = algoSelect.value;
    const tabTheory = document.getElementById('tab-theory');
    if (theoryData[type]) {
        // Use marked to parse markdown if available, else simple replace
        if (typeof marked !== 'undefined') {
            tabTheory.innerHTML = marked.parse(theoryData[type]);
            // Apply highlight.js
            if (typeof hljs !== 'undefined') {
                tabTheory.querySelectorAll('pre code').forEach((block) => {
                    hljs.highlightElement(block);
                });
            }
        } else {
            tabTheory.innerHTML = '<pre style="white-space: pre-wrap;">' + theoryData[type] + '</pre>';
        }
    } else {
        tabTheory.innerHTML = "<p>No theory available for this algorithm.</p>";
    }
}

// Init
window.addEventListener('DOMContentLoaded', () => {
    initVisualizer();
    updateTheoryContent();
});

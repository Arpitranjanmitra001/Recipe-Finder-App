// Recipe Finder App - Main JavaScript File
// This file handles all the app functionality including API calls, DOM manipulation, and user interactions

// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const recipesGrid = document.getElementById('recipesGrid');
const loadingSpinner = document.getElementById('loadingSpinner');
const noResults = document.getElementById('noResults');
const recipeModal = document.getElementById('recipeModal');
const modalContent = document.getElementById('modalContent');
const closeBtn = document.querySelector('.close-btn');

// TheMealDB API Base URL
const API_BASE_URL = 'https://www.themealdb.com/api/json/v1/1';

// Event Listeners
document.addEventListener('DOMContentLoaded', function() {
    // Search button click event
    searchBtn.addEventListener('click', handleSearch);
    
    // Enter key press in search input
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });
    
    // Close modal when clicking close button
    closeBtn.addEventListener('click', closeModal);
    
    // Close modal when clicking outside
    recipeModal.addEventListener('click', function(e) {
        if (e.target === recipeModal) {
            closeModal();
        }
    });
    
    // Close modal with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && !recipeModal.classList.contains('hidden')) {
            closeModal();
        }
    });
});

/**
 * Main search function that handles user input and fetches recipes
 */
async function handleSearch() {
    const searchTerm = searchInput.value.trim();
    
    // Validate search input
    if (!searchTerm) {
        showMessage('Please enter a search term', 'error');
        return;
    }
    
    // Show loading state
    showLoading(true);
    hideNoResults();
    clearRecipesGrid();
    
    try {
        // Try to search by recipe name first
        let recipes = await searchRecipesByName(searchTerm);
        
        // If no results, try searching by ingredient
        if (!recipes || recipes.length === 0) {
            recipes = await searchRecipesByIngredient(searchTerm);
        }
        
        // If still no results, try searching by category
        if (!recipes || recipes.length === 0) {
            recipes = await searchRecipesByCategory(searchTerm);
        }
        
        // Display results
        if (recipes && recipes.length > 0) {
            displayRecipes(recipes);
        } else {
            showNoResults();
        }
        
    } catch (error) {
        console.error('Search error:', error);
        showMessage('An error occurred while searching. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

/**
 * Search recipes by name using TheMealDB API
 * @param {string} name - Recipe name to search for
 * @returns {Array} Array of recipe objects
 */
async function searchRecipesByName(name) {
    try {
        const response = await fetch(`${API_BASE_URL}/search.php?s=${encodeURIComponent(name)}`);
        const data = await response.json();
        return data.meals || [];
    } catch (error) {
        console.error('Error searching by name:', error);
        return [];
    }
}

/**
 * Search recipes by ingredient using TheMealDB API
 * @param {string} ingredient - Ingredient to search for
 * @returns {Array} Array of recipe objects
 */
async function searchRecipesByIngredient(ingredient) {
    try {
        const response = await fetch(`${API_BASE_URL}/filter.php?i=${encodeURIComponent(ingredient)}`);
        const data = await response.json();
        return data.meals || [];
    } catch (error) {
        console.error('Error searching by ingredient:', error);
        return [];
    }
}

/**
 * Search recipes by category using TheMealDB API
 * @param {string} category - Category to search for
 * @returns {Array} Array of recipe objects
 */
async function searchRecipesByCategory(category) {
    try {
        const response = await fetch(`${API_BASE_URL}/filter.php?c=${encodeURIComponent(category)}`);
        const data = await response.json();
        return data.meals || [];
    } catch (error) {
        console.error('Error searching by category:', error);
        return [];
    }
}

/**
 * Display recipes in the grid layout
 * @param {Array} recipes - Array of recipe objects
 */
function displayRecipes(recipes) {
    recipes.forEach(recipe => {
        const recipeCard = createRecipeCard(recipe);
        recipesGrid.appendChild(recipeCard);
    });
}

/**
 * Create a recipe card element
 * @param {Object} recipe - Recipe object from API
 * @returns {HTMLElement} Recipe card DOM element
 */
function createRecipeCard(recipe) {
    const card = document.createElement('div');
    card.className = 'recipe-card';
    
    // Create card content
    card.innerHTML = `
        <img src="${recipe.strMealThumb}" alt="${recipe.strMeal}" class="recipe-image" 
             onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
        <div class="recipe-info">
            <h3 class="recipe-title">${recipe.strMeal}</h3>
            <span class="recipe-category">${recipe.strCategory || 'Unknown Category'}</span>
            <button class="view-details-btn" onclick="showRecipeDetails('${recipe.idMeal}')">
                View Details
            </button>
        </div>
    `;
    
    return card;
}

/**
 * Show detailed recipe information in a modal
 * @param {string} recipeId - Recipe ID from TheMealDB
 */
async function showRecipeDetails(recipeId) {
    try {
        // Show loading in modal
        showModal();
        modalContent.innerHTML = `
            <div class="loading-spinner">
                <div class="spinner"></div>
                <p>Loading recipe details...</p>
            </div>
        `;
        
        // Fetch detailed recipe information
        const response = await fetch(`${API_BASE_URL}/lookup.php?i=${recipeId}`);
        const data = await response.json();
        
        if (data.meals && data.meals[0]) {
            const recipe = data.meals[0];
            displayRecipeModal(recipe);
        } else {
            modalContent.innerHTML = `
                <div class="modal-body">
                    <h3>Recipe not found</h3>
                    <p>Sorry, we couldn't load the recipe details.</p>
                </div>
            `;
        }
        
    } catch (error) {
        console.error('Error fetching recipe details:', error);
        modalContent.innerHTML = `
            <div class="modal-body">
                <h3>Error</h3>
                <p>Failed to load recipe details. Please try again.</p>
            </div>
        `;
    }
}

/**
 * Display recipe details in the modal
 * @param {Object} recipe - Detailed recipe object
 */
function displayRecipeModal(recipe) {
    // Extract ingredients and measurements
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
        const ingredient = recipe[`strIngredient${i}`];
        const measure = recipe[`strMeasure${i}`];
        
        if (ingredient && ingredient.trim()) {
            ingredients.push({
                ingredient: ingredient.trim(),
                measure: measure ? measure.trim() : ''
            });
        }
    }
    
    // Create modal content
    modalContent.innerHTML = `
        <div class="modal-header">
            <h2 class="modal-title">${recipe.strMeal}</h2>
            <span class="modal-category">${recipe.strCategory || 'Unknown Category'}</span>
        </div>
        <div class="modal-body">
            <img src="${recipe.strMealThumb}" alt="${recipe.strMeal}" class="modal-image"
                 onerror="this.src='https://via.placeholder.com/800x300?text=No+Image'">
            
            <div class="modal-section">
                <h3>Ingredients</h3>
                <ul class="ingredients-list">
                    ${ingredients.map(item => `
                        <li>${item.measure ? item.measure + ' ' : ''}${item.ingredient}</li>
                    `).join('')}
                </ul>
            </div>
            
            <div class="modal-section">
                <h3>Instructions</h3>
                <p class="instructions">${recipe.strInstructions || 'No instructions available.'}</p>
            </div>
            
            ${recipe.strYoutube ? `
                <div class="modal-section">
                    <h3>Video Tutorial</h3>
                    <a href="${recipe.strYoutube}" target="_blank" class="youtube-link">
                        <i class="fab fa-youtube"></i> Watch on YouTube
                    </a>
                </div>
            ` : ''}
        </div>
    `;
}

/**
 * Show the modal
 */
function showModal() {
    recipeModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
}

/**
 * Close the modal
 */
function closeModal() {
    recipeModal.classList.add('hidden');
    document.body.style.overflow = 'auto'; // Restore scrolling
}

/**
 * Show loading spinner
 * @param {boolean} show - Whether to show or hide the spinner
 */
function showLoading(show) {
    if (show) {
        loadingSpinner.classList.remove('hidden');
    } else {
        loadingSpinner.classList.add('hidden');
    }
}

/**
 * Show no results message
 */
function showNoResults() {
    noResults.classList.remove('hidden');
}

/**
 * Hide no results message
 */
function hideNoResults() {
    noResults.classList.add('hidden');
}

/**
 * Clear the recipes grid
 */
function clearRecipesGrid() {
    recipesGrid.innerHTML = '';
}

/**
 * Show a message to the user
 * @param {string} message - Message to display
 * @param {string} type - Message type ('error', 'success', 'info')
 */
function showMessage(message, type = 'info') {
    // Create a simple toast message
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    
    // Style the toast
    Object.assign(toast.style, {
        position: 'fixed',
        top: '20px',
        right: '20px',
        background: type === 'error' ? '#ff6b6b' : '#667eea',
        color: 'white',
        padding: '15px 20px',
        borderRadius: '8px',
        zIndex: '10000',
        boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
        transform: 'translateX(100%)',
        transition: 'transform 0.3s ease'
    });
    
    document.body.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
        toast.style.transform = 'translateX(0)';
    }, 100);
    
    // Remove after 3 seconds
    setTimeout(() => {
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => {
            document.body.removeChild(toast);
        }, 300);
    }, 3000);
}

// Add some sample searches for demonstration
document.addEventListener('DOMContentLoaded', function() {
    // Add some helpful search suggestions
    const searchSuggestions = [
        'Chicken', 'Pasta', 'Beef', 'Fish', 'Vegetarian', 
        'Italian', 'Mexican', 'Asian', 'Dessert', 'Breakfast'
    ];
    
    // You could add a suggestions dropdown here if desired
    console.log('Recipe Finder App loaded successfully!');
    console.log('Try searching for:', searchSuggestions.join(', '));
});
// 
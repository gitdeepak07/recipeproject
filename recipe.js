// Escape HTML to prevent XSS
function escapeHtml(str) {
  return (str || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let currentRecipe = null;
let favoriteRecipeIds = new Set();

function getFavoriteIds() {
  fetch('getFavIds.php')
    .then(res => res.json())
    .then(data => { if (data.success) { favoriteRecipeIds = new Set(data.favorites); } })
    .catch(err => console.error('Error fetching favorite IDs:', err));
}

// Open modal with details
function openModal(recipe) {
  currentRecipe = recipe;
  document.getElementById('modalImg').src = recipe.image_url || 'placeholder.jpg';
  document.getElementById('modalTitle').textContent = recipe.title;

  function formatToList(text, title) {
    if (!text || text.trim() === '') return '';
    const items = text.split('\n').filter(item => item.trim() !== '');
    if (items.length === 0) return '';
    const listType = title.toLowerCase().includes('instructions') ? 'ol' : 'ul';
    let html = `<h3 class="modal-section-title">${title}</h3><${listType}>`;
    items.forEach(item => { html += `<li>${escapeHtml(item)}</li>`; });
    html += `</${listType}>`;
    return html;
  }

  const detailsContainer = document.getElementById('modalDetails');
  detailsContainer.innerHTML = '';
  detailsContainer.innerHTML += formatToList(recipe.ingredients, 'Ingredients');
  detailsContainer.innerHTML += formatToList(recipe.instructions, 'Instructions');

  const favBtn = document.getElementById('favoriteBtn');
  function updateFavoriteButton() {
    if (favoriteRecipeIds.has(String(recipe.recipe_id))) {
      favBtn.textContent = '✅ Remove from Favorites';
      favBtn.classList.add('favorited');
    } else {
      favBtn.textContent = '⭐ Add to Favorites';
      favBtn.classList.remove('favorited');
    }
  }
  updateFavoriteButton();

  favBtn.onclick = () => {
    const isFavorited = favoriteRecipeIds.has(String(recipe.recipe_id));
    const endpoint = isFavorited ? 'removeFav.php' : 'addFav.php';
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'recipe_id=' + encodeURIComponent(recipe.recipe_id)
    })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        if (isFavorited) {
          favoriteRecipeIds.delete(String(recipe.recipe_id));
        } else {
          favoriteRecipeIds.add(String(recipe.recipe_id));
        }
        updateFavoriteButton();
      } else {
        alert(data.message || 'An error occurred.');
      }
    })
    .catch(err => console.error('Error updating favorite:', err));
  };

  fetch('getComment.php?recipe_id=' + encodeURIComponent(recipe.recipe_id))
    .then(res => res.json())
    .then(comments => {
      const list = document.getElementById('commentList');
      list.innerHTML = '';
      comments.forEach(c => {
        const li = document.createElement('li');
        li.textContent = c.comment_text;
        list.appendChild(li);
      });
    })
    .catch(err => console.error('Error loading comments:', err));

  document.getElementById('recipeModal').style.display = 'flex';
}

function closeModal() {
  document.getElementById('recipeModal').style.display = 'none';
}

function addComment(event) {
    if (event) event.preventDefault();
    const input = document.getElementById('commentInput');
    if (!currentRecipe) return alert('No recipe selected');
    if (input.value.trim()) {
        fetch('addComment.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: 'recipe_id=' + encodeURIComponent(currentRecipe.recipe_id) +
                  '&comment_text=' + encodeURIComponent(input.value)
        })
        .then(res => res.text())
        .then(msg => {
            input.value = '';
            openModal(currentRecipe); // Refresh comments
        })
        .catch(err => alert('Error: ' + err));
    }
}

// This function runs when the page is fully loaded
document.addEventListener('DOMContentLoaded', () => {
  // First, get the list of favorite recipe IDs
  getFavoriteIds();

  // --- THIS IS THE NEW LOGIC TO CHECK THE URL ---
  // 1. It reads the recipe ID from the URL (e.g., ?id=123)
  const urlParams = new URLSearchParams(window.location.search);
  const recipeIdToOpen = urlParams.get('id');

  const grid = document.getElementById('recipeGrid');
  
  // 2. It fetches all recipes from the server
  fetch('getRecipes.php')
    .then(res => res.json())
    .then(recipes => {
      grid.innerHTML = '';
      let recipeToOpen = null;

      // Create all the recipe cards on the page
      recipes.forEach(recipe => {
        const card = document.createElement('div');
        card.className = 'card';
        card.style.cursor = 'pointer';
        card.innerHTML = `
          <img src="${recipe.image_url || 'placeholder.jpg'}" alt="${escapeHtml(recipe.title)}" class="recipe-image">
          <div class="card-content">
            <h3>${escapeHtml(recipe.title)}</h3>
            <p>${escapeHtml((recipe.instructions || '').substring(0, 80))}...</p>
          </div>
        `;
        card.onclick = () => openModal(recipe);
        grid.appendChild(card);

        // 3. While creating cards, it looks for the recipe that matches the ID from the URL
        if (recipeIdToOpen && String(recipe.recipe_id) === recipeIdToOpen) {
          recipeToOpen = recipe;
        }
      });

      // 4. If a matching recipe was found, it automatically opens its details
      if (recipeToOpen) {
        openModal(recipeToOpen);
      }
    })
    .catch(err => console.error('Error loading recipes:', err));
});
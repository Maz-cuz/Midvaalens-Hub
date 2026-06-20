const API_URL = 'https://midvaalens-hub.onrender.com';

const $ = (selector) => document.querySelector(selector);

const toast = (message, type = 'info') => {
  const node = $("#toast");
  node.textContent = message;
  node.classList.add("show");
  setTimeout(() => node.classList.remove("show"), 2400);
};

const formData = (form) => Object.fromEntries(new FormData(form).entries());

// API Calls
const api = {
  posts: {
    getAll: async () => {
      const res = await fetch(`${API_URL}/posts`);
      return res.json();
    },
    create: async (post) => {
      const res = await fetch(`${API_URL}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(post)
      });
      return res.json();
    },
    deleteAll: async () => {
      const res = await fetch(`${API_URL}/posts`, {
        method: 'DELETE'
      });
      return res.json();
    }
  },
  channels: {
    get: async () => {
      const res = await fetch(`${API_URL}/channels`);
      return res.json();
    },
    save: async (channels) => {
      const res = await fetch(`${API_URL}/channels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(channels)
      });
      return res.json();
    }
  },
  ai: {
    generate: async (goal) => {
      const res = await fetch(`${API_URL}/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal })
      });
      return res.json();
    }
  },
  stats: {
    get: async () => {
      const res = await fetch(`${API_URL}/stats`);
      return res.json();
    }
  }
};

const updateMetrics = async () => {
  try {
    const stats = await api.stats.get();
    $("#draftCount").textContent = stats.drafts || 0;
    $("#scheduledCount").textContent = stats.scheduled || 0;
    $("#publishedCount").textContent = stats.published || 0;
    $("#channelCount").textContent = stats.channels || 0;
  } catch (error) {
    console.error('Error updating metrics:', error);
  }
};

const renderPosts = async () => {
  try {
    const posts = await api.posts.getAll();
    const list = $("#postList");
    list.innerHTML = posts.length
      ? posts
          .map(
            (post) => `
              <article class="post-card">
                <div>
                  <h3>${post.title}</h3>
                  <p class="meta">${post.platform} - ${new Date(post.date).toLocaleString()}</p>
                  <p class="meta">${post.notes || "No notes yet"}</p>
                </div>
                <span class="pill">${post.status}</span>
              </article>`
          )
          .join("")
      : `<p class="meta">No posts planned yet.</p>`;
    await updateMetrics();
  } catch (error) {
    console.error('Error rendering posts:', error);
    toast('Error loading posts');
  }
};

const loadChannels = async () => {
  try {
    const channels = await api.channels.get();
    const form = $("#channelForm");
    Object.entries(channels).forEach(([key, value]) => {
      if (form.elements[key]) form.elements[key].value = value;
    });
    await updateMetrics();
  } catch (error) {
    console.error('Error loading channels:', error);
  }
};

$("#postForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const postData = formData(event.currentTarget);
    await api.posts.create(postData);
    await renderPosts();
    event.currentTarget.reset();
    toast("Post saved");
  } catch (error) {
    console.error('Error saving post:', error);
    toast("Error saving post");
  }
});

$("#channelForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const channels = formData(event.currentTarget);
    await api.channels.save(channels);
    await updateMetrics();
    toast("Connections saved");
  } catch (error) {
    console.error('Error saving channels:', error);
    toast("Error saving channels");
  }
});

$("#aiForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const goal = formData(event.currentTarget).goal;
    const result = await api.ai.generate(goal);
    $("#aiOutput").textContent = result.loop;
    toast("AI loop generated");
  } catch (error) {
    console.error('Error generating AI loop:', error);
    toast("Error generating AI loop");
  }
});

$("#seedBtn").addEventListener("click", async () => {
  const posts = await api.posts.getAll();
  if (posts.length && !confirm("Replace the current planner with starter posts?")) return;
  
  try {
    // Clear existing posts
    await api.posts.deleteAll();
    
    // Add starter posts
    const today = new Date();
    const starterPosts = [
      { title: "Weekend fixture poster", platform: "Instagram", date: today.toISOString().slice(0, 16), status: "scheduled", notes: "Include kickoff time and venue." },
      { title: "Training ground short", platform: "TikTok", date: today.toISOString().slice(0, 16), status: "draft", notes: "Use best skills clips and upbeat caption." },
      { title: "Match recap video", platform: "YouTube", date: today.toISOString().slice(0, 16), status: "draft", notes: "Add score, scorers, and player of the match." }
    ];
    
    for (const post of starterPosts) {
      await api.posts.create(post);
    }
    
    await renderPosts();
    toast("Starter week loaded");
  } catch (error) {
    console.error('Error loading starter week:', error);
    toast("Error loading starter week");
  }
});

$("#clearPosts").addEventListener("click", async () => {
  if (!confirm("Clear all planned posts?")) return;
  try {
    await api.posts.deleteAll();
    await renderPosts();
    toast("Planner cleared");
  } catch (error) {
    console.error('Error clearing posts:', error);
    toast("Error clearing posts");
  }
});

// Initialize
renderPosts();
loadChannels();
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const STORAGE_KEY = "ab_portfolio_projects_v1";
const PROFILE_KEY = "ab_portfolio_profile_v1";

// Demo password. This is NOT secure authentication.
const DEMO_PASSWORD = "plan2027";

let projects = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
let toastTimer;

$("#year").textContent = new Date().getFullYear();

/* MOBILE NAVIGATION */

$("#menuToggle").addEventListener("click", () => {
  const nav = $("#mainNav");

  nav.classList.toggle("open");

  $("#menuToggle").setAttribute(
    "aria-expanded",
    nav.classList.contains("open")
  );
});

$$(".main-nav a").forEach(link => {
  link.addEventListener("click", () => {
    $("#mainNav").classList.remove("open");
  });
});

/* NOTIFICATION */

function showToast(message) {
  const toast = $("#toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

/* MODAL FUNCTIONS */

function openModal(id) {
  $(id).classList.add("show");
  $(id).setAttribute("aria-hidden", "false");
}

function closeModal(modal) {
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
}

$("#adminOpen").addEventListener("click", () => {
  openModal("#adminModal");
});

$$("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    closeModal(button.closest(".modal"));
  });
});

$$(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      closeModal(modal);
    }
  });
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    $$(".modal.show").forEach(closeModal);
  }
});

/* ADMIN LOGIN */

$("#loginForm").addEventListener("submit", event => {
  event.preventDefault();

  if ($("#adminPassword").value === DEMO_PASSWORD) {

    closeModal($("#adminModal"));

    $("#adminPassword").value = "";
    $("#loginError").textContent = "";

    openModal("#dashboardModal");

    renderAdminProjects();

  } else {

    $("#loginError").textContent =
      "Incorrect demo password. Try the password shown in the project instructions.";

  }
});

$("#logoutButton").addEventListener("click", () => {
  closeModal($("#dashboardModal"));
});

/* ADMIN TABS */

$$(".tab-button").forEach(button => {

  button.addEventListener("click", () => {

    $$(".tab-button").forEach(tab => {
      tab.classList.toggle("selected", tab === button);
    });

    $$(".tab-panel").forEach(panel => {
      panel.hidden = panel.id !== button.dataset.tab;
    });

  });

});

/* SAVE PROJECTS */

function saveProjects() {

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(projects)
  );

  renderProjects();
  renderAdminProjects();

}

/* PREVENT HTML INJECTION IN TEXT */

function escapeHTML(value = "") {

  return String(value).replace(/[&<>"']/g, char => {

    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char];

  });

}

/* DISPLAY PUBLISHED PROJECTS */

function renderProjects() {

  const grid = $("#projectGrid");
  const gallery = $("#galleryGrid");

  $$(".sample-project", grid).forEach(card => {
    card.remove();
  });

  gallery.innerHTML = "";

  const published = projects.filter(project => {
    return project.status === "published";
  });

  $("#emptyProjects").hidden = published.length > 0;

  published.forEach((project, index) => {

    const card = document.createElement("article");

    card.className = "project-card";

    const image = project.image
      ? `<img class="project-art"
              style="width:100%;object-fit:cover"
              src="${project.image}"
              alt="${escapeHTML(project.title)}">`
      : `<div class="project-art art-one">
           <span>${String(index + 1).padStart(2, "0")} / PROJECT</span>
         </div>`;

    card.innerHTML = `
      ${image}

      <div class="project-info">

        <small>
          ${escapeHTML(project.category || "PROJECT")}
          ·
          ${escapeHTML(project.location || "")}
        </small>

        <h3>${escapeHTML(project.title)}</h3>

        <p>${escapeHTML(project.description)}</p>

        ${
          project.document && project.allowDownload
          ? `<a class="text-link"
                download="${escapeHTML(project.documentName)}"
                href="${project.document}">
                Download selected PDF →
             </a>`
          : ""
        }

      </div>
    `;

    grid.appendChild(card);

    if (project.image) {

      const tile = document.createElement("div");

      tile.className = "gallery-tile";

      tile.style.backgroundImage = `url("${project.image}")`;

      tile.innerHTML = `
        <span>${escapeHTML(project.title)}</span>
      `;

      gallery.appendChild(tile);

    }

  });

  if (!gallery.children.length) {

    gallery.innerHTML = `
      <div class="gallery-tile gallery-one">
        <span>Urban Form</span>
      </div>

      <div class="gallery-tile gallery-two">
        <span>City Structure</span>
      </div>

      <div class="gallery-tile gallery-three">
        <span>Green Spaces</span>
      </div>
    `;

  }

}

/* ADMIN PROJECT LIST */

function renderAdminProjects() {

  const list = $("#adminProjectList");

  list.innerHTML = "";

  if (!projects.length) {

    list.innerHTML = `
      <p class="form-help">
        No owner-added projects yet.
      </p>
    `;

    return;
  }

  projects.forEach((project, index) => {

    const row = document.createElement("div");

    row.className = "admin-project";

    const title = document.createElement("div");

    title.innerHTML = `
      <strong>${escapeHTML(project.title)}</strong>
      <br>
      <span class="status">
        ${escapeHTML(project.status)}
      </span>
    `;

    const actions = document.createElement("div");

    if (project.status !== "published") {

      const publish = document.createElement("button");

      publish.textContent = "Approve & publish";

      publish.addEventListener("click", () => {

        projects[index].status = "published";

        saveProjects();

        showToast("Project published.");

      });

      actions.appendChild(publish);

    }

    const remove = document.createElement("button");

    remove.textContent = "Delete";

    remove.addEventListener("click", () => {

      if (confirm("Delete this project from this browser?")) {

        projects.splice(index, 1);

        saveProjects();

        showToast("Project deleted.");

      }

    });

    actions.appendChild(remove);

    row.append(title, actions);

    list.appendChild(row);

  });

}

/* READ UPLOADED FILES */

function readAsDataURL(file) {

  return new Promise((resolve, reject) => {

    if (!file) {
      return resolve("");
    }

    const reader = new FileReader();

    reader.onload = () => {
      resolve(reader.result);
    };

    reader.onerror = reject;

    reader.readAsDataURL(file);

  });

}

/* ADD NEW PROJECT */

$("#projectForm").addEventListener("submit", async event => {

  event.preventDefault();

  const form = event.currentTarget;

  const data = new FormData(form);

  const imageFile = data.get("image");
  const pdfFile = data.get("document");

  if (
    imageFile.size > 0 &&
    !["image/jpeg", "image/png", "image/webp"].includes(imageFile.type)
  ) {

    return showToast("Choose a JPG, PNG, or WEBP image.");

  }

  if (
    imageFile.size > 3 * 1024 * 1024 ||
    pdfFile.size > 5 * 1024 * 1024
  ) {

    return showToast("Demo upload limit: image 3 MB, PDF 5 MB.");

  }

  if (
    pdfFile.size > 0 &&
    pdfFile.type !== "application/pdf"
  ) {

    return showToast("Only PDF documents are accepted.");

  }

  const image = await readAsDataURL(
    imageFile.size ? imageFile : null
  );

  const document = await readAsDataURL(
    pdfFile.size ? pdfFile : null
  );

  projects.unshift({

    title: data.get("title").trim(),

    category: data.get("category").trim(),

    location: data.get("location").trim(),

    description: data.get("description").trim(),

    image,

    document,

    documentName: pdfFile.name || "",

    allowDownload: data.get("download") === "on",

    status: data.get("status")

  });

  try {

    saveProjects();

    form.reset();

    showToast("Project saved in this browser.");

  } catch (error) {

    projects.shift();

    showToast(
      "Browser storage is full. Try a smaller image or PDF."
    );

  }

});

/* UPDATE PROFESSIONAL PROFILE */

$("#profileForm").addEventListener("submit", event => {

  event.preventDefault();

  const data = new FormData(event.currentTarget);

  profile = Object.fromEntries(data.entries());

  localStorage.setItem(
    PROFILE_KEY,
    JSON.stringify(profile)
  );

  applyProfile();

  showToast("Profile details saved in this browser.");

});

/* APPLY PROFILE INFORMATION */

function applyProfile() {

  if (profile.bio) {
    $("#profileBio").textContent = profile.bio;
  }

  if (profile.location) {
    $("#locationText").textContent = profile.location;
  }

  if (profile.email) {

    $("#emailLink").textContent = profile.email;

    $("#emailLink").href = `mailto:${profile.email}`;

  }

  if (profile.phone) {

    $("#phoneLink").textContent = profile.phone;

    $("#phoneLink").href =
      `tel:${profile.phone.replace(/[^\d+]/g, "")}`;

  }

  const form = $("#profileForm");

  if (form && Object.keys(profile).length) {

    Object.entries(profile).forEach(([key, value]) => {

      if (form.elements[key]) {
        form.elements[key].value = value;
      }

    });

  }

}

/* CONTACT FORM */

$("#contactForm").addEventListener("submit", event => {

  event.preventDefault();

  const data = new FormData(event.currentTarget);

  const subject = encodeURIComponent(
    data.get("subject") || "Portfolio inquiry"
  );

  const body = encodeURIComponent(
    `Name: ${data.get("name")}
Email: ${data.get("email")}

${data.get("message")}`
  );

  const address = profile.email || "hello@example.com";

  if (address === "hello@example.com") {

    showToast(
      "Please add the engineer's real email in Admin > Profile & Contact."
    );

  }

  window.location.href =
    `mailto:${address}?subject=${subject}&body=${body}`;

});

/* INITIALIZE WEBSITE */

applyProfile();

renderProjects();

const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");
const currentYear = document.querySelector("#current-year");
const appointmentForm = document.querySelector("#appointment-form");
const blogSearch = document.querySelector("#blog-search");
const blogCards = Array.from(document.querySelectorAll(".blog-card"));
const blogFilters = Array.from(document.querySelectorAll("[data-blog-category]"));

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

const revealSelectors = [
  ".hero-copy",
  ".hero-art",
  ".section-heading",
  ".practice-card",
  ".blog-heading",
  ".blog-preview-card",
  ".news-heading",
  ".news-card",
  ".about-visual",
  ".about-copy",
  ".step",
  ".location-grid > *",
  ".contact-panel",
  ".practice-page-heading",
  ".area-card",
  ".practice-page-cta",
  ".blog-controls",
  ".blog-card",
  ".reading-layout > .eyebrow",
  ".reading-layout > h1",
  ".reading-layout > .page-lead",
  ".draft-notice",
  ".reading-section",
  ".page-updated",
  ".instagram-profile",
  ".instagram-link-card",
];
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

if (!motionPreference.matches && "IntersectionObserver" in window) {
  const revealElements = document.querySelectorAll(revealSelectors.join(","));

  if (revealElements.length > 0) {
    revealElements.forEach((element) => element.classList.add("scroll-reveal"));
    document.documentElement.classList.add("motion-enabled");

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -32px 0px",
    });

    revealElements.forEach((element) => revealObserver.observe(element));
  }
}

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    menuToggle.setAttribute("aria-label", isExpanded ? "Abrir menu" : "Fechar menu");
    navigation.classList.toggle("is-open", !isExpanded);
  });

  navigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Abrir menu");
      navigation.classList.remove("is-open");
    });
  });
}

if (blogSearch && blogCards.length > 0) {
  const blogResults = document.querySelector("#blog-results");
  const blogEmpty = document.querySelector("#blog-empty");
  let activeCategory = "all";

  const filterBlog = () => {
    const query = blogSearch.value.trim().toLocaleLowerCase("pt-BR");
    let visibleCount = 0;

    blogCards.forEach((card) => {
      const categories = card.dataset.category.split(/\s+/);
      const matchesCategory = activeCategory === "all" || categories.includes(activeCategory);
      const matchesSearch = card.textContent.toLocaleLowerCase("pt-BR").includes(query);
      const isVisible = matchesCategory && matchesSearch;

      card.hidden = !isVisible;
      if (isVisible) {
        visibleCount += 1;
      }
    });

    if (blogResults) {
      blogResults.textContent = `${visibleCount} ${visibleCount === 1 ? "artigo encontrado" : "artigos encontrados"}.`;
    }

    if (blogEmpty) {
      blogEmpty.hidden = visibleCount > 0;
    }
  };

  blogSearch.addEventListener("input", filterBlog);

  blogFilters.forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.blogCategory;
      blogFilters.forEach((filter) => {
        filter.setAttribute("aria-pressed", String(filter === button));
      });
      filterBlog();
    });
  });

  filterBlog();
}

const newsFeed = document.querySelector("#news-feed");

if (newsFeed) {
  const newsStatus = document.querySelector("#news-status");
  const newsUpdated = document.querySelector("#news-updated");
  const refreshNewsButton = document.querySelector("#refresh-news");
  const newsEndpoint = "https://www.cnj.jus.br/wp-json/wp/v2/posts?per_page=6&orderby=date&order=desc&_fields=date_gmt,link,title,excerpt";
  let isLoadingNews = false;

  const plainText = (html) => {
    const parsedContent = new DOMParser().parseFromString(html, "text/html");
    return (parsedContent.body.textContent || "").replace(/\s+/g, " ").trim();
  };

  const createNewsCard = (item) => {
    const title = plainText(item.title && item.title.rendered ? item.title.rendered : "");
    const summary = plainText(item.excerpt && item.excerpt.rendered ? item.excerpt.rendered : "");
    let articleUrl;

    try {
      articleUrl = new URL(item.link);
    } catch (error) {
      console.error("Link inválido recebido no feed de notícias do CNJ.", error);
      return null;
    }

    if (!title || articleUrl.origin !== "https://www.cnj.jus.br") {
      return null;
    }

    const article = document.createElement("article");
    article.className = "news-card";

    const published = document.createElement("time");
    const publishedDate = new Date(item.date_gmt || item.date);
    published.className = "news-card-date";
    if (!Number.isNaN(publishedDate.getTime())) {
      published.dateTime = publishedDate.toISOString();
      published.textContent = publishedDate.toLocaleDateString("pt-BR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } else {
      published.textContent = "Notícia recente";
    }

    const heading = document.createElement("h2");
    heading.className = "news-card-title";
    heading.textContent = title;

    const excerpt = document.createElement("p");
    excerpt.className = "news-card-excerpt";
    excerpt.textContent = summary.length > 240 ? `${summary.slice(0, 237)}...` : summary;

    const link = document.createElement("a");
    link.className = "news-card-link";
    link.href = articleUrl.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Ler notícia no CNJ ↗";

    article.append(published, heading, excerpt, link);
    return article;
  };

  const loadNews = async () => {
    if (isLoadingNews) {
      return;
    }

    isLoadingNews = true;
    newsFeed.setAttribute("aria-busy", "true");
    if (newsStatus) {
      newsStatus.textContent = "Carregando as notícias mais recentes...";
    }
    if (refreshNewsButton) {
      refreshNewsButton.disabled = true;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(newsEndpoint, {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`O serviço de notícias respondeu com o status ${response.status}.`);
      }

      const items = await response.json();
      if (!Array.isArray(items)) {
        throw new Error("O serviço de notícias retornou um formato inesperado.");
      }

      const cards = items.map(createNewsCard).filter(Boolean);
      if (cards.length === 0) {
        throw new Error("O serviço não retornou notícias válidas.");
      }

      newsFeed.replaceChildren(...cards);
      if (newsUpdated) {
        newsUpdated.textContent = `Atualizado em ${new Date().toLocaleString("pt-BR")}.`;
      }
      if (newsStatus) {
        newsStatus.textContent = `${cards.length} notícias recentes do Conselho Nacional de Justiça. A página tenta atualizar a cada 15 minutos enquanto estiver aberta.`;
      }
    } catch (error) {
      console.error("Não foi possível carregar as notícias do CNJ.", error);
      if (newsStatus) {
        const previousNewsMessage = newsFeed.childElementCount > 0
          ? " As notícias exibidas são as últimas carregadas."
          : " Tente novamente ou consulte o site do CNJ.";
        newsStatus.textContent = `Não foi possível atualizar as notícias agora.${previousNewsMessage}`;
      }
    } finally {
      window.clearTimeout(timeoutId);
      isLoadingNews = false;
      newsFeed.setAttribute("aria-busy", "false");
      if (refreshNewsButton) {
        refreshNewsButton.disabled = false;
      }
    }
  };

  if (refreshNewsButton) {
    refreshNewsButton.addEventListener("click", loadNews);
  }

  loadNews();
  window.setInterval(loadNews, 15 * 60 * 1000);
}

if (appointmentForm) {
  const appointmentDate = appointmentForm.querySelector("#appointment-date");
  const appointmentStatus = document.querySelector("#appointment-status");
  const whatsappFallback = document.querySelector("#appointment-whatsapp-link");
  const confirmationLink = document.querySelector("#appointment-confirmation-link");

  if (appointmentDate) {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    appointmentDate.min = `${today.getFullYear()}-${month}-${day}`;
  }

  appointmentForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!appointmentForm.reportValidity()) {
      return;
    }

    const formData = new FormData(appointmentForm);
    const selectedDate = new Date(`${formData.get("date")}T12:00:00`);
    const dateLabel = new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "long",
    }).format(selectedDate);
    const message = [
      "Olá! Gostaria de solicitar um agendamento de atendimento jurídico.",
      `Nome: ${formData.get("name").toString().trim()}`,
      `Data de preferência: ${dateLabel}`,
      `Período: ${formData.get("period")}`,
      `Modalidade: ${formData.get("format")}`,
      "",
      "Entendo que o agendamento depende de confirmação do escritório.",
    ].join("\n");
    const whatsappUrl = `https://wa.me/557592025225?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank", "noopener");

    if (appointmentStatus) {
      appointmentStatus.textContent = "Uma nova aba foi solicitada com sua mensagem. Envie o texto pelo WhatsApp para o escritório receber o pedido. Se a aba não abrir, use o link abaixo.";
    }

    if (whatsappFallback) {
      whatsappFallback.href = whatsappUrl;
      whatsappFallback.hidden = false;
    }

    if (confirmationLink) {
      confirmationLink.hidden = false;
    }
  });
}

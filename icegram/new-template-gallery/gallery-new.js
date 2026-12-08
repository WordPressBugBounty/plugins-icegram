(function (window, document) {
  "use strict";

  var m = window.m;
  if (!m) {
    console.error("Icegram Gallery: Mithril (window.m) must be loaded first.");
    return;
  }

  if (!window._wpThemeSettings || !window._wpThemeSettings.settings) {
    console.warn(
      "Icegram Gallery: _wpThemeSettings.settings was not found. " +
      "Falling back to settings in gallery-data.json."
    );
  }

  var DEFAULT_JSON_PATH = "https://www.icegram.com/gallery/wp-content/uploads/ig-gallery-templaes/engage/ig-galleryitem.json";
  var root = null;

  function asText(value, fallback) {
    return value == null || value === "" ? (fallback || "") : String(value);
  }

  function titleOf(project) {
    var title = project && project.title;
    if (title && typeof title === "object") title = title.rendered;
    return decodeHTML(asText(title, "Untitled"));
  }

  function imageOf(item) {
    if (!item) return "";
    var image = item.image || item.feature_image;
    if (image && typeof image === "object") return image.guid || image.url || "";
    return asText(image || item.image_url || item.feature_image_url, "");
  }

  function decodeHTML(value) {
    var textarea = document.createElement("textarea");
    textarea.innerHTML = asText(value, "");
    return textarea.value;
  }

  function categoryIds(project) {
    var value = project.custom_category;

    if (value == null) return [];
    if (!Array.isArray(value)) value = [value];

    return value
      .filter(function (id) {
          return id != null && String(id).trim() !== "";
      })
      .map(function (id) {
          return String(id);
      });
  }

  function categoryVisible(category) {
    var visible = category.visible;
    if (visible == null) visible = category.is_visible_in_gallery;
    return visible == null || visible === true || visible === 1 ||
      visible === "1" || visible === "yes";
  }

  function normaliseData(data) {
    data = data || {};
    var categories = Array.isArray(data.categories) ? data.categories : [];
    var galleryitem = Array.isArray(data.galleryitem) ? data.galleryitem : [];

    var localizedSettings =
      window._wpThemeSettings &&
      window._wpThemeSettings.settings &&
      typeof window._wpThemeSettings.settings === "object"
        ? window._wpThemeSettings.settings
        : {};

    var jsonSettings =
      data.settings && typeof data.settings === "object"
        ? data.settings
        : {};

    var settings = Object.assign({}, jsonSettings, localizedSettings);

    return {
      settings: settings,
      categories: categories.filter(categoryVisible),
      galleryitem: galleryitem,
      campaigns: data.campaigns || {},
      popupData: data.popupData || data.popups || {}
    };
  }

  var Gallery = {
    data: null,
    categories: [],
    galleryitem: [],
    filteredgalleryitem: [],
    isLoading: true,
    error: null,
    currentPage: 1,
    itemsPerPage: 9,
    searchQuery: "",
    totalItems: 0,
    showCategoryFilter: true,
    hasInteracted: false,
    selectedCategory: null,
    currentFilter: "all",
    showOverlay: false,
    currentProject: null,
    currentCampaign: null,

    oninit: function () {
      var element = document.getElementById("ig-gallery-root");
      var jsonPath = (element && element.getAttribute("data-gallery-json")) ||
        DEFAULT_JSON_PATH;
      this.loadData(jsonPath);
    },

    loadData: function (path) {
      var self = this;
      this.isLoading = true;
      this.error = null;
      fetch(path, { credentials: "same-origin" })
        .then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          return response.json();
        })
        .then(function (raw) {
          var data = normaliseData(raw);
          self.data = data;
          self.categories = data.categories;
          self.galleryitem = data.galleryitem;
          self.filteredgalleryitem = [];
          self.totalItems = 0;
          self.isLoading = false;
          m.redraw();
        })
        .catch(function (error) {
          console.error("Icegram Gallery JSON load error:", error);
          self.error = "We're unable to load the gallery right now. Please try again in a few moments.";
          self.isLoading = false;
          m.redraw();
        });
    },

    getFilteredgalleryitem: function () {
      var self = this;
      var query = this.searchQuery.trim().toLowerCase();

      return this.galleryitem.filter(function (project) {
          var ids = categoryIds(project);

          var matchesCategory = self.currentFilter === "all" ||
              ids.includes(String(self.currentFilter));

          var title = titleOf(project).toLowerCase();
          var description = asText(project.description || project.content, "");

          if (description && typeof description === "object") {
              description = description.rendered || "";
          }

          var matchesSearch = !query || title.indexOf(query) !== -1 ||
              decodeHTML(description).toLowerCase().indexOf(query) !== -1;

          return matchesCategory && matchesSearch;
      });
    },

    refreshResults: function () {
      var all = this.getFilteredgalleryitem();
      this.totalItems = all.length;
      this.currentPage = 1;
      this.filteredgalleryitem = all.slice(0, this.itemsPerPage);
      this.isLoading = false;
    },

    handleSearch: function (event) {
      this.searchQuery = event.target.value;
      if (this.searchQuery.trim()) {
        this.hasInteracted = true;
        this.showCategoryFilter = false;
        this.refreshResults();
      } else {
        this.showAllCategories();
      }
    },

    handleFilterChange: function (filter) {
      this.currentFilter = String(filter);
      this.selectedCategory = this.categories.find(function (category) {
        return String(category.id) === String(filter);
      }) || null;
      this.hasInteracted = true;
      this.showCategoryFilter = false;
      this.refreshResults();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    showAllCategories: function () {
      this.currentFilter = "all";
      this.currentPage = 1;
      this.totalItems = 0;
      this.filteredgalleryitem = [];
      this.hasInteracted = false;
      this.showCategoryFilter = true;
      this.searchQuery = "";
      this.selectedCategory = null;
    },

    loadMoregalleryitem: function () {
      if (this.isLoading) return;
      var all = this.getFilteredgalleryitem();
      var nextPage = this.currentPage + 1;
      this.filteredgalleryitem = all.slice(0, nextPage * this.itemsPerPage);
      this.currentPage = nextPage;
      this.totalItems = all.length;
    },

    openProject: function (project) {
      this.currentProject = project;
      var campaignId = asText(project.campaign_id || project.campaignId || project.id);
      var campaigns = this.data && this.data.campaigns;
      this.currentCampaign = (campaigns && (campaigns[campaignId] || campaigns[project.slug])) || null;
      this.showOverlay = true;
    },

    view: function () {
      var self = this;
      var settings = (this.data && this.data.settings) || {};
      var galleryitem = this.filteredgalleryitem;
      var project = this.currentProject;
      var plan = project ? Number(project.plan || 0) : 0;
      var userPlan = Number(settings.ig_plan || 0);
      var slug = project ? asText(project.slug) : "";
      var campaignId = project ? asText(project.campaign_id || project.campaignId || project.id) : "";
      var previewUrl = _wpThemeSettings.settings.cmapaign_preview_url + encodeURIComponent(campaignId);
      var useUrl = settings.use_url
        ? settings.use_url + (settings.use_url.indexOf("?") === -1 ? "?" : "&") +
          "action=fetch_messages&campaign_id=" + encodeURIComponent(campaignId) +
          "&gallery_item=" + encodeURIComponent(slug) + "&_ajax_nonce=" + encodeURIComponent(settings.import_gallery_nonce)
        : "?action=fetch_messages&campaign_id=" + encodeURIComponent(campaignId) +
          "&gallery_item=" + encodeURIComponent(slug) + "&_ajax_nonce=" + encodeURIComponent(settings.import_gallery_nonce);

      return m(".font-nunito.min-h-screen", [
        this.error && m(".bg-red-100.border-l-4.border-red-500.text-red-700.p-4.mb-4", [
          m("p", this.error),
          m("button.mt-2.bg-red-500.text-white.px-3.py-1.rounded", {
            type: "button",
            onclick: function () { self.loadData((document.getElementById("ig-gallery-root") || {}).getAttribute("data-gallery-json") || DEFAULT_JSON_PATH); }
          }, "Retry")
        ]),

        m(".max-w-6xl.mx-auto.px-4", [
          m("a", {
            href: settings.help_url || "https://www.icegram.com/docs/category/icegram-engage/customize-gallery-templates/",
            target: "_blank",
            rel: "noopener noreferrer"
          }, m("button.font-sans.font-bold.text-2xl.w-8.h-8.text-black.fixed.z-50.bg-gray-200.rounded-full.shadow-md", {
            type: "button", title: "Need help?", style: { top: "3rem", right: "1rem" }
          }, "?")),

          m("h3.text-xl.font-medium.font-black.mb-6",
            settings.heading || "Select a ready-made message template to save time. Start by selecting a template that fits your goal."),

          m(".mb-6.flex.items-center.gap-4", [
            m("input.flex-1.py-2.px-4.text-lg.border-2.border-gray-300.rounded-lg", {
              type: "search",
              placeholder: "Search templates...",
              value: this.searchQuery,
              oninput: function (event) { self.handleSearch(event); }
            }),
            m("button.bg-indigo-600.text-white.text-sm.font-semibold.py-2.px-3.rounded.focus:outline-none", {
              type: "button",
              onclick: function () { self.showAllCategories(); }
            }, "Show All")
          ]),

          this.showCategoryFilter
            ? (this.isLoading
              ? m(".flex.justify-center.py-8", "Loading gallery…")
              : m(".grid.grid-cols-1.sm:grid-cols-2.gap-8.mb-10",
                this.categories.map(function (category) {
                  var image = imageOf(category);
                  return m(".relative.rounded-xl.shadow-md.overflow-hidden.cursor-pointer.group", {
                    key: category.id,
                    onclick: function () { self.handleFilterChange(category.id); },
                    style: { height: "350px", border: String(self.currentFilter) === String(category.id) ? "2px solid #3b82f6" : "1px solid #e5e7eb" }
                  }, [
                    m(".absolute.inset-0.overflow-hidden.flex.items-center.justify-center", [
                      m("div.w-full.h-full.category-bg-zoom", {
                        style: image
                          ? { backgroundImage: "url(" + JSON.stringify(image).slice(1, -1) + ")", backgroundSize: "cover", backgroundPosition: "center" }
                          : { background: "linear-gradient(to right, #f5f5f5, #e5e5e5)" }
                      }),
                      !image && m(".absolute.inset-0.flex.items-center.justify-center", [
                        m("span.text-gray-700.font-semibold.text-xl", category.name)
                      ])
                    ]),
                    m(".absolute.inset-0.opacity-0.group-hover:opacity-100.transition-opacity", {
                      style: { background: "linear-gradient(to bottom, transparent, rgba(0,0,0,.7))", transitionDuration: "500ms" }
                    }),
                    m(".absolute.inset-0.flex.items-center.justify-center.opacity-0.group-hover:opacity-100", [
                      m("button.bg-white.text-indigo-600.font-semibold.py-2.px-5.rounded.shadow-md", {
                        type: "button",
                        onclick: function (event) { event.stopPropagation(); self.handleFilterChange(category.id); }
                      }, "See templates ➜")
                    ])
                  ]);
                })))
            : m(".mb-6.flex.justify-between.items-start.gap-4", [
              m("div", [
                m("h3.text-2xl.font-medium.mt-2",
                  this.searchQuery.trim() ? "Search results" : (this.selectedCategory ? this.selectedCategory.name : ""))
              ]),
              m("button.text-gray-500.text-sm.font-medium.focus:outline-none", {
                type: "button", onclick: function () { self.showAllCategories(); }
              }, "Back to all categories")
            ]),

          this.hasInteracted && this.isLoading && m(".flex.justify-center.py-8", "Loading templates…"),

          this.hasInteracted && !this.isLoading && galleryitem.length > 0 &&
            m(".grid.grid-cols-1.sm:grid-cols-2.md:grid-cols-3.gap-6",
              galleryitem.map(function (item, index) {
                var image = imageOf(item);
                return m(".relative.group.overflow-hidden.rounded-lg.shadow-md.hover:shadow-lg.cursor-pointer", {
                  key: item.id || item.slug || index,
                  onclick: function () { self.openProject(item); }
                }, [
                  m("img.w-full.object-cover", {
                    src: image || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3C/svg%3E",
                    alt: titleOf(item),
                    loading: index < 3 ? "eager" : "lazy",
                    decoding: "async",
                    style: { minHeight: "16rem", aspectRatio: "4 / 3", objectFit: "cover", borderStyle: "none" }
                  }),
                  m(".p-4", [
                    m("h3.font-medium.text-lg.flex.items-center.justify-between.gap-2", [
                      titleOf(item),
                      Number(item.plan) === 3
                        ? m("span.text-xs.bg-purple-100.text-purple-800.font-semibold.px-2.py-1.rounded", "Max")
                        : Number(item.plan) === 2
                          ? m("span.text-xs.bg-blue-100.text-blue-800.font-semibold.px-2.py-1.rounded", "Pro")
                          : null
                    ])
                  ])
                ]);
              })),

          this.hasInteracted && !this.isLoading && galleryitem.length === 0 &&
            m(".text-center.py-12.text-gray-500", "No gallery items found matching your criteria."),

          this.hasInteracted && galleryitem.length > 0 && galleryitem.length < this.totalItems &&
            m(".text-center.py-6", m("button.bg-indigo-600.text-white.px-4.py-2.rounded", {
              type: "button", onclick: function () { self.loadMoregalleryitem(); }
            }, "Load more")),

          this.hasInteracted && galleryitem.length > 0 && galleryitem.length >= this.totalItems &&
            m(".text-center.py-6.text-gray-500", "You've reached the end of results.")
        ]),

        this.showOverlay && project && m(".fixed.inset-0.bg-black.bg-opacity-90.flex.flex-col", {
          style: { zIndex: 99999 }
        }, [
          m(".bg-white.w-full.h-full.flex.flex-col", [
            m(".flex.items-center.justify-between.bg-gray-100.px-4.py-2.border-b", [
              m(".flex.space-x-2", [
                m(".w-3.h-3.bg-red-500.rounded-full"),
                m(".w-3.h-3.bg-yellow-400.rounded-full"),
                m(".w-3.h-3.bg-green-500.rounded-full")
              ]),
              m("input.flex-1.mx-4.text-sm.px-3.py-1.rounded-md.bg-white.border.text-gray-600.text-center.focus:outline-none", {
                value: project.link, readonly: true
              }),
              userPlan >= plan
                ? m("a", { href: useUrl }, m("button.bg-indigo-600.text-white.text-sm.font-semibold.py-2.px-3.mr-3.rounded.focus:outline-none", {
                    type: "button"
                  }, "Use This"))
                : m("a", {
                    href: settings.pricing_url || "https://www.icegram.com/pricing/?utm_source=ig_inapp&utm_medium=ig_gallery&utm_campaign=get_" + (plan === 3 ? "max" : "pro"),
                    target: "_blank", rel: "noopener noreferrer"
                  }, m("button.text-white.text-sm.font-semibold.py-2.px-3.mr-3.rounded.focus:outline-none", {
                    type: "button", style: { backgroundColor: "hsl(169, 79%, 40%)" }
                  }, "Get The " + (plan === 3 ? "Max" : "Pro") + " Plan")),
              m("button.text-gray-600.text-xl.font-bold.focus:outline-none", {
                type: "button",
                title: "Close",
                onclick: function () { self.showOverlay = false; self.currentProject = null; self.currentCampaign = null; }
              }, "×")
            ]),
            m(".flex-1.overflow-hidden", [
              m("iframe.w-full.h-full", {
                src: previewUrl,
                allowfullscreen: true,
                frameborder: 0,
                title: titleOf(project),
                class: "bg-white"
              })
            ])
          ])
        ])
      ]);
    }
  };

  function addStyles() {
    if (document.getElementById("ig-gallery-standalone-styles")) return;
    var style = document.createElement("style");
    style.id = "ig-gallery-standalone-styles";
    style.textContent =
      ".post-type-ig_campaign #wpcontent{background-color: white;padding-left: 0 !important}"+
      ".font-nunito{font-family:Nunito,Arial,sans-serif}" +
      ".category-bg-zoom{transform:scale(1);transition:transform 700ms ease-out}" +
      ".group:hover .category-bg-zoom{transform:scale(1.1)}" +
      "#ig-gallery-root{background:#fff}" +
      "@keyframes igGalleryFadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}" +
      ".animate-fade-in-up{animation:igGalleryFadeIn .4s ease-out forwards}";
    document.head.appendChild(style);
    var font = document.createElement("link");
    font.rel = "stylesheet";
    font.href = "https://fonts.googleapis.com/css2?family=Nunito:wght@200;300;400;600;700;800&display=swap";
    document.head.appendChild(font);
  }

  function mountGallery() {
    root = document.getElementById("ig-gallery-root");
    if (!root || root.__igGalleryMounted) return;
    root.__igGalleryMounted = true;
    addStyles();
    m.mount(root, Gallery);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountGallery, { once: true });
  } else {
    mountGallery();
  }

  window.IcegramStandaloneGallery = {
    mount: mountGallery,
    component: Gallery
  };
})(window, document);

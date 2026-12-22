// The viewfinder on the example building goes to what the step in view is about (data-look, in shares of the picture).
export default function storyFinder() {
  const picture = document.querySelector(".story__picture")
  if (!picture) return
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) picture.style.setProperty("--look", entry.target.dataset.look)
      }
    },
    { rootMargin: "-45% 0px -45% 0px" },
  )
  for (const step of document.querySelectorAll("[data-look]")) observer.observe(step)
}

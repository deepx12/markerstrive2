import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);


// 3D Tilt Effect for Section Images
document.querySelectorAll('.tilt-effect').forEach(container => {
  const img = container.querySelector('img');

  container.addEventListener('mousemove', (e) => {
    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = (y - centerY) / 10;
    const rotateY = (centerX - x) / 10;

    gsap.to(img, {
      rotateX: rotateX,
      rotateY: rotateY,
      scale: 1.05,
      duration: 0.5,
      ease: 'power2.out'
    });
  });

  container.addEventListener('mouseleave', () => {
    gsap.to(img, {
      rotateX: 0,
      rotateY: 0,
      scale: 1,
      duration: 0.5,
      ease: 'power2.out'
    });
  });
});

// Navbar background change on scroll
window.addEventListener('scroll', () => {
  const nav = document.querySelector('nav');
  if (window.scrollY > 50) {
    nav.classList.add('glass');
  } else {
    nav.classList.remove('glass');
  }
});

// Reveal animations
const reveals = document.querySelectorAll('.reveal');

reveals.forEach((el) => {
  gsap.fromTo(el,
    {
      opacity: 0,
      y: 50
    },
    {
      opacity: 1,
      y: 0,
      duration: 1,
      ease: 'power4.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 95%',
        toggleActions: 'play none none none'
      }
    }
  );
});

// Hero reveal animation logic already handles the content
// Removed rock parallax animations as the rock has been removed


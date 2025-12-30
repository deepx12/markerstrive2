import * as THREE from 'three';

class ThreeSceneInstance {
    constructor(container, type) {
        this.container = container;
        this.type = type;
        this.rocks = [];
        this.debris = [];
        this.mouseX = 0;
        this.mouseY = 0;
        this.targetMouseX = 0;
        this.targetMouseY = 0;
        this.init();
    }

    init() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        this.camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 3000);
        this.camera.position.z = 1000;

        this.scene = new THREE.Scene();

        if (this.type === 'hero') {
            this.createHeroScene();
        }

        // Shared Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);

        this.pointLight = new THREE.PointLight(0x007bff, 3, 2000);
        this.pointLight.position.set(500, 500, 500);
        this.scene.add(this.pointLight);

        const pointLight2 = new THREE.PointLight(0xffaa00, 1.5, 1500);
        pointLight2.position.set(-500, -500, 200);
        this.scene.add(pointLight2);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setSize(width, height);
        this.container.appendChild(this.renderer.domElement);

        this.container.addEventListener('mousemove', (e) => this.onMouseMove(e));
        window.addEventListener('resize', () => this.onResize());

        this.animate();
    }

    createHeroScene() {
        // Starfield
        const starsGeometry = new THREE.BufferGeometry();
        const starsMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 1.5 });
        const starsVertices = [];
        for (let i = 0; i < 2000; i++) {
            starsVertices.push(THREE.MathUtils.randFloatSpread(3000), THREE.MathUtils.randFloatSpread(3000), THREE.MathUtils.randFloatSpread(3000));
        }
        starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3));
        this.scene.add(new THREE.Points(starsGeometry, starsMaterial));

        const asteroidShader = {
            uniforms: {
                time: { value: 0 },
                color1: { value: new THREE.Color(0x1a1a1a) }, // Lighter Rock
                color2: { value: new THREE.Color(0x00f2ff) }, // Vivid Cyan
                glowIntensity: { value: 0.8 },
                lightPos: { value: new THREE.Vector3(500, 500, 500) }
            },
            vertexShader: `
                varying vec2 vUv;
                varying float vNoise;
                varying vec3 vNormal;
                varying vec3 vViewPosition;
                uniform float time;
                
                float hash(vec3 p) {
                    p = fract(p * 0.3183099 + 0.1);
                    p *= 17.0;
                    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
                }
                float noise(vec3 x) {
                    vec3 i = floor(x);
                    vec3 f = fract(x);
                    f = f * f * (3.0 - 2.0 * f);
                    return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                               mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                           mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                               mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
                }

                void main() {
                    vUv = uv;
                    vNormal = normalize(normalMatrix * normal);
                    
                    // Displacement
                    float n = noise(position * 0.12 + time * 0.04);
                    n += 0.4 * noise(position * 0.4 + time * 0.08);
                    vNoise = n;
                    
                    float displace = vNoise * 6.5; 
                    vec3 newPosition = position + normal * displace;
                    
                    vec4 mvPosition = modelViewMatrix * vec4(newPosition, 1.0);
                    vViewPosition = -mvPosition.xyz;
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                varying float vNoise;
                varying vec3 vNormal;
                varying vec3 vViewPosition;
                uniform vec3 color1;
                uniform vec3 color2;
                uniform float glowIntensity;
                uniform float time;
                uniform vec3 lightPos;

                void main() {
                    // Diffuse lighting
                    vec3 normal = normalize(vNormal);
                    vec3 lightDir = normalize(lightPos - vViewPosition);
                    float diffuse = max(dot(normal, lightDir), 0.1);
                    
                    // Glowing veins based on noise
                    float veinThreshold = 0.55; // Lower for more glow
                    float vein = smoothstep(veinThreshold, veinThreshold + 0.15, vNoise);
                    float pulse = 0.8 + 0.2 * sin(time * 1.5);
                    
                    vec3 rockBase = color1 * diffuse;
                    vec3 glow = color2 * pulse * glowIntensity * 4.0;
                    
                    vec3 finalColor = mix(rockBase, glow, vein);
                    
                    // Subtle rim light
                    float rim = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0);
                    finalColor += color2 * pow(rim, 4.0) * 0.3 * pulse;
                    
                    gl_FragColor = vec4(finalColor, 1.0);
                }
            `
        };

        // Create Main Rock Meshes
        for (let i = 0; i < 20; i++) {
            const geometry = new THREE.IcosahedronGeometry(15, 4);
            const material = new THREE.ShaderMaterial({
                uniforms: THREE.UniformsUtils.clone(asteroidShader.uniforms),
                vertexShader: asteroidShader.vertexShader,
                fragmentShader: asteroidShader.fragmentShader
            });

            const mesh = new THREE.Mesh(geometry, material);
            const r = 400 + Math.random() * 500;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;

            mesh.position.set(
                r * Math.sin(phi) * Math.cos(theta),
                r * Math.sin(phi) * Math.sin(theta),
                r * Math.cos(phi)
            );

            mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
            mesh.scale.setScalar(Math.random() * 4 + 1.2);
            mesh.userData.orbitRadius = r;
            mesh.userData.orbitSpeed = 0.0003 + Math.random() * 0.0007;
            mesh.userData.angle = Math.random() * Math.PI * 2;

            this.scene.add(mesh);
            this.rocks.push(mesh);
        }

        // Debris (Shader but smaller pieces)
        for (let i = 0; i < 150; i++) {
            const geometry = new THREE.IcosahedronGeometry(1.5, 1);
            const material = new THREE.ShaderMaterial({
                uniforms: THREE.UniformsUtils.clone(asteroidShader.uniforms),
                vertexShader: asteroidShader.vertexShader,
                fragmentShader: asteroidShader.fragmentShader
            });
            const mesh = new THREE.Mesh(geometry, material);
            const r = 150 + Math.random() * 950;
            const theta = Math.random() * Math.PI * 2;

            mesh.position.set(
                r * Math.cos(theta),
                r * Math.sin(theta),
                THREE.MathUtils.randFloatSpread(1500)
            );

            mesh.userData.orbitRadius = r;
            mesh.userData.orbitSpeed = 0.001 + Math.random() * 0.003;
            mesh.userData.angle = Math.random() * Math.PI * 2;

            this.scene.add(mesh);
            this.debris.push(mesh);
        }
    }

    onMouseMove(event) {
        const rect = this.container.getBoundingClientRect();
        this.targetMouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.targetMouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    onResize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const time = Date.now() * 0.001;

        // Smooth camera movement
        this.mouseX += (this.targetMouseX - this.mouseX) * 0.1;
        this.mouseY += (this.targetMouseY - this.mouseY) * 0.1;

        if (this.type === 'hero') {
            this.camera.position.x += (this.mouseX * 350 - this.camera.position.x) * 0.08;
            this.camera.position.y += (-this.mouseY * 350 - this.camera.position.y) * 0.08;
            this.camera.lookAt(this.scene.position);

            // Animate Main Rocks (Orbit + Rotation + Shaders)
            this.rocks.forEach((rock) => {
                rock.userData.angle += rock.userData.orbitSpeed;
                rock.position.x = rock.userData.orbitRadius * Math.cos(rock.userData.angle);
                rock.position.z = rock.userData.orbitRadius * Math.sin(rock.userData.angle);
                rock.rotation.x += 0.001;
                rock.rotation.y += 0.001;

                // Update shader uniforms
                if (rock.material.uniforms) {
                    rock.material.uniforms.time.value = time;
                }
            });

            // Animate Debris
            this.debris.forEach((piece) => {
                piece.userData.angle += piece.userData.orbitSpeed;
                piece.position.x = piece.userData.orbitRadius * Math.cos(piece.userData.angle);
                piece.position.z = piece.userData.orbitRadius * Math.sin(piece.userData.angle);
                piece.position.y += Math.sin(time + piece.userData.orbitRadius) * 0.05;
                piece.rotation.x += 0.005;
                piece.rotation.z += 0.005;
                if (piece.material.uniforms) {
                    piece.material.uniforms.time.value = time;
                }
            });
        }

        this.renderer.render(this.scene, this.camera);
    }
}

export const init3D = (container, type) => {
    return new ThreeSceneInstance(container, type);
};

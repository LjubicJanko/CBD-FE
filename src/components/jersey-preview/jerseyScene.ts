import {
    BufferGeometry,
    CanvasTexture,
    DirectionalLight,
    DoubleSide,
    HemisphereLight,
    Mesh,
    MeshStandardMaterial,
    PerspectiveCamera,
    Scene,
    SRGBColorSpace,
    WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Sport } from '../../types/CustomOrder';
import { JerseyLook, paintSheet } from '../../util/jersey/paintSheet';

const MODEL_URL = '/models/jersey-shirt.glb';
const TEXTURE_PIXELS = 1024;
const START_YAW = -0.2;
const SLEEVE_TOP = 0.72;
const COLLAR_TOP = 0.944;

export type JerseyScene = {
    update: (look: JerseyLook, logo: HTMLImageElement | null) => void;
    turnTo: (angle: number) => void;
    rotate: (delta: number) => void;
    dispose: () => void;
};

export type JerseySceneOptions = {
    onTurn: (facingFront: boolean) => void;
    onLost: () => void;
    reducedMotion: boolean;
};

const withoutSleeves = (shirt: BufferGeometry): BufferGeometry => {
    const uv = shirt.getAttribute('uv');
    const index = shirt.index?.array ?? [];
    const kept: number[] = [];
    for (let i = 0; i < index.length; i += 3) {
        const triangle = [index[i], index[i + 1], index[i + 2]];
        const v =
            triangle.reduce((sum, vertex) => sum + uv.getY(vertex), 0) / 3;
        if (v < SLEEVE_TOP || v > COLLAR_TOP) kept.push(...triangle);
    }
    const tankTop = shirt.clone();
    tankTop.setIndex(kept);
    return tankTop;
};

const loadShirt = async (): Promise<BufferGeometry> => {
    const model = await new GLTFLoader().loadAsync(MODEL_URL);
    let geometry: BufferGeometry | undefined;
    model.scene.traverse((node) => {
        if (node instanceof Mesh) geometry ??= node.geometry;
    });
    if (!geometry) throw new Error('The shirt model has no mesh');
    geometry.rotateX(Math.PI / 2);
    geometry.center();
    return geometry;
};

export const createJerseyScene = async (
    container: HTMLElement,
    { onTurn, onLost, reducedMotion }: JerseySceneOptions
): Promise<JerseyScene> => {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    let shirt: BufferGeometry;
    try {
        shirt = await loadShirt();
    } catch (error) {
        renderer.dispose();
        renderer.forceContextLoss();
        throw error;
    }
    const tankTop = withoutSleeves(shirt);
    const geometries: Record<Sport, BufferGeometry> = {
        FOOTBALL: shirt,
        BASKETBALL: tankTop,
    };

    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);

    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = TEXTURE_PIXELS;
    const context = sheet.getContext('2d');
    const texture = new CanvasTexture(sheet);
    texture.flipY = false;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const material = new MeshStandardMaterial({
        map: texture,
        roughness: 0.8,
        side: DoubleSide,
    });
    const mesh = new Mesh(shirt, material);
    const scene = new Scene();
    const key = new DirectionalLight(0xffffff, 1.7);
    key.position.set(-4, 5, 7);
    const rim = new DirectionalLight(0xffffff, 0.8);
    rim.position.set(6, 2, -3);
    scene.add(mesh, new HemisphereLight(0xffffff, 0x777777, 2), key, rim);
    const camera = new PerspectiveCamera(28, 1, 0.1, 100);

    let yaw = START_YAW;
    let frame = 0;

    const render = () => {
        mesh.rotation.y = yaw;
        renderer.render(scene, camera);
        onTurn(Math.cos(yaw) >= 0);
    };

    const resize = () => {
        const { width, height } = container.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.position.set(0, 0.3, Math.max(14, 14 / camera.aspect));
        camera.lookAt(0, -0.1, 0);
        camera.updateProjectionMatrix();
        render();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const stopTurning = () => cancelAnimationFrame(frame);

    const handleLost = (event: Event) => {
        event.preventDefault();
        onLost();
    };
    canvas.addEventListener('webglcontextlost', handleLost);

    return {
        update: (look, logo) => {
            if (!context) return;
            paintSheet(context, TEXTURE_PIXELS, look, logo);
            texture.needsUpdate = true;
            mesh.geometry = geometries[look.sport];
            render();
        },
        turnTo: (angle) => {
            stopTurning();
            const full = 2 * Math.PI;
            const target = angle + Math.round((yaw - angle) / full) * full;
            if (reducedMotion) {
                yaw = target;
                render();
                return;
            }
            const step = () => {
                const left = target - yaw;
                const done = Math.abs(left) < 0.004;
                yaw = done ? target : yaw + left * 0.14;
                render();
                if (!done) frame = requestAnimationFrame(step);
            };
            frame = requestAnimationFrame(step);
        },
        rotate: (delta) => {
            stopTurning();
            yaw += delta;
            render();
        },
        dispose: () => {
            stopTurning();
            observer.disconnect();
            canvas.removeEventListener('webglcontextlost', handleLost);
            shirt.dispose();
            tankTop.dispose();
            material.dispose();
            texture.dispose();
            renderer.dispose();
            renderer.forceContextLoss();
            canvas.remove();
        },
    };
};

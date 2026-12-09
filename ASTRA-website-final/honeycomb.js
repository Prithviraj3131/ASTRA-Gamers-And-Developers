(() => {

    const root = document.querySelector(".astra-honeycomb");

    if (!root) return;

    const stage = root.querySelector(".honey-stage");
    const ribbon = root.querySelector(".honey-ribbon");

    const photos = [
        ...root.querySelector(".honey-source")
            .content.querySelectorAll("img")
    ];

    if (!photos.length) return;

    const reduced = matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    /* =====================================
       CUSTOMIZABLE SETTINGS
    ===================================== */

    const SETTINGS = {
        rows: 3,
        columns: Math.max(20, photos.length),
        gap: 26,
        speed: 0.030,
        curvature: 20,
        depth: 18,
        rotation: 10,
        navigationStep: 2
    };

    const cells = [];
    const ns = "http://www.w3.org/2000/svg";

    const points =
        "90,0 180,52 180,156 90,208 0,156 0,52";

    /* Create SVG elements */

    function make(tag, attributes) {

        const element = document.createElementNS(ns, tag);

        for (const [key, value] of Object.entries(attributes)) {
            element.setAttribute(key, value);
        }

        return element;
    }

    /* =====================================
       GENERATE HEXAGONAL PHOTOGRAPHS
    ===================================== */

    for (let r = 0; r < SETTINGS.rows; r++) {

        for (let c = 0; c < SETTINGS.columns; c++) {

            const i = r * SETTINGS.columns + c;

            const photo = photos[
                (c * SETTINGS.rows + r) % photos.length
            ];

            const cell = document.createElement("div");

            cell.className = "honey-cell";

            const svg = make("svg", {
                viewBox: "0 0 180 208",
                role: "img",
                "aria-label": photo.alt
            });

            const defs = make("defs", {});

            const clip = make("clipPath", {
                id: `astra-hex-${i}`
            });

            clip.append(
                make("polygon", { points })
            );

            defs.append(clip);
            svg.append(defs);

            /* Insert photograph */

            const image = make("image", {
                href: photo.getAttribute("src"),
                width: 180,
                height: 208,
                preserveAspectRatio: "xMidYMid slice",
                "clip-path": `url(#astra-hex-${i})`
            });

            svg.append(image);

            /* Animated border */

            const edge = make("polygon", {
                points,
                class: "honey-edge"
            });

            edge.style.animationDelay = `-${i * 0.61}s`;

            svg.append(edge);
            cell.append(svg);
            ribbon.append(cell);

            cells.push({
                el: cell,
                r,
                c
            });
        }
    }

    /* =====================================
       RIBBON STATE
    ===================================== */

    let w = 180;
    let h = 208;
    let step = 204;

    let offset = 0;
    let last = 0;

    let playing = !reduced.matches;
    let hovered = false;
    let dragging = false;
    let visible = true;

    let px = 0;

    /* Responsive sizing */

    function resize() {

        w = parseFloat(
            getComputedStyle(cells[0].el).width
        ) || 180;

        h = w / 0.866;
        step = w + SETTINGS.gap;
    }

    new ResizeObserver(resize).observe(stage);

    resize();

    /* Pause rendering when outside viewport */

    new IntersectionObserver(([entry]) => {

        visible = entry.isIntersecting;

    }).observe(stage);

    /* Infinite wrapping */

    const mod = (n, m) => ((n % m) + m) % m;

    /* =====================================
       ANIMATION LOOP
    ===================================== */

    function frame(t) {

        const dt = Math.min(t - last, 40);

        last = t;

        if (visible) {

            if (playing && !hovered && !dragging) {
                offset -= dt * SETTINGS.speed;
            }

            const period = SETTINGS.columns * step;

            for (const { el, r, c } of cells) {

                const x = mod(
                    c * step +
                    (r % 2) * step / 2 +
                    offset +
                    period / 2,
                    period
                ) - period / 2;

                /* Ribbon curvature */

                const wave =
                    SETTINGS.curvature * Math.sin(x / 360);

                const y =
                    (r - (SETTINGS.rows - 1) / 2) *
                    (h * 0.75 + SETTINGS.gap * 0.866)
                    - h / 2
                    + wave;

                const z =
                    SETTINGS.depth * Math.cos(x / 360);

                const rotation =
                    SETTINGS.rotation * Math.sin(x / 360);

                el.style.transform = `
                    translate3d(
                        ${x - w / 2}px,
                        ${y}px,
                        ${z}px
                    )
                    rotateY(${rotation}deg)
                `;
            }
        }

        requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);

    /* =====================================
       PAUSE ON HOVER
    ===================================== */

    stage.addEventListener("pointerenter", e => {

        if (e.pointerType === "mouse") {
            hovered = true;
        }
    });

    stage.addEventListener("pointerleave", () => {

        hovered = false;
    });

    /* =====================================
       DRAGGABLE RIBBON
    ===================================== */

    stage.addEventListener("pointerdown", e => {

        if (e.button !== 0) return;

        dragging = true;
        px = e.clientX;

        stage.setPointerCapture(e.pointerId);
    });

    stage.addEventListener("pointermove", e => {

        if (dragging) {

            offset += e.clientX - px;
            px = e.clientX;
        }
    });

    for (const event of [
        "pointerup",
        "pointercancel",
        "lostpointercapture"
    ]) {

        stage.addEventListener(event, () => {

            dragging = false;
        });
    }

    /* =====================================
       NAVIGATION BUTTONS
    ===================================== */

    const move = direction => {

        offset +=
            direction * step * SETTINGS.navigationStep;
    };

    root.querySelector('[data-honey="prev"]').onclick =
        () => move(1);

    root.querySelector('[data-honey="next"]').onclick =
        () => move(-1);

    const pause = root.querySelector('[data-honey="pause"]');

    function sync() {

        pause.textContent = playing ? "Pause" : "Play";
    }

    sync();

    pause.onclick = () => {

        playing = !playing;
        sync();
    };

    /* Keyboard navigation */

    stage.addEventListener("keydown", e => {

        if (
            e.key === "ArrowLeft" ||
            e.key === "ArrowRight"
        ) {

            e.preventDefault();

            move(e.key === "ArrowLeft" ? 1 : -1);
        }
    });

})();
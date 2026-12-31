// Reworked procedural PS1-style Corpse Farm body-horror models for "Голодная грядка"
// Uses the exact 6 materials from index.html (soil, skin, rot, meat, bone, dark)
// with zero external dependencies (Three.js r128).
(function (global) {
  function countTris(root) {
    let tris = 0;
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry;
      if (g.index) tris += g.index.count / 3;
      else if (g.attributes && g.attributes.position) tris += g.attributes.position.count / 3;
    });
    return Math.round(tris);
  }

  function createLibrary(deps) {
    const { THREE, M, mesh, box, ball } = deps;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const UP = V(0, 1, 0);
    const cyl = (rt, rb, h, seg = 5) => new THREE.CylinderGeometry(rt, rb, h, seg);
    const cone = (r, h, seg = 4) => new THREE.ConeGeometry(r, h, seg);
    const torus = (r, t, rs = 5, ts = 10) => new THREE.TorusGeometry(r, t, rs, ts);
    const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
    const scl = (o, x, y, z) => { o.scale.set(x, y, z); return o; };

    // Seamless tapered segment connecting exact 3D points p1 -> p2
    function seg(p1, p2, r1, r2, m, parent, radial = 5, open = false) {
      const a = Array.isArray(p1) ? V(...p1) : p1;
      const b = Array.isArray(p2) ? V(...p2) : p2;
      const d = b.clone().sub(a);
      const len = d.length();
      if (len < 1e-4) return null;
      const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, radial, 1, open), m);
      o.position.copy(a).add(b).multiplyScalar(0.5);
      o.quaternion.setFromUnitVectors(UP, d.normalize());
      parent.add(o);
      return o;
    }

    // Smooth curved organic chain (spines, necks, roots, ribs, antlers, tendrils)
    function chain(pts, rStart, rEnd, m, parent, radial = 5, capTip = false) {
      const g = new THREE.Group();
      parent.add(g);
      const n = pts.length - 1;
      for (let i = 0; i < n; i++) {
        const t0 = i / n;
        const t1 = (i + 1) / n;
        const r0 = rStart + (rEnd - rStart) * t0;
        const r1 = rStart + (rEnd - rStart) * t1;
        seg(pts[i], pts[i + 1], r0, capTip && i === n - 1 ? 0.005 : r1, m, g, radial);
        if (i > 0 && r0 > 0.03) {
          const j = ball(r0 * 1.03);
          mesh(j, m, pts[i][0], pts[i][1], pts[i][2], g);
        }
      }
      return g;
    }

    // Skeletal / fleshy clawed hand
    function clawHand(wrist, dir, s, m, parent, fingers = 4) {
      const g = new THREE.Group();
      g.position.set(wrist[0], wrist[1], wrist[2]);
      const d = V(dir[0], dir[1], dir[2]).normalize();
      g.quaternion.setFromUnitVectors(UP, d);
      parent.add(g);
      scl(mesh(ball(0.065 * s), m, 0, 0.03 * s, 0, g), 0.9, 1.15, 0.55);
      for (let i = 0; i < fingers; i++) {
        const u = fingers === 1 ? 0 : (i / (fingers - 1) - 0.5) * 2;
        const x0 = u * 0.048 * s;
        const len1 = (0.14 + (1 - Math.abs(u)) * 0.04) * s;
        const len2 = (0.12 + (1 - Math.abs(u)) * 0.02) * s;
        const spread = u * 0.055 * s;
        const bend = 0.06 * s;
        chain([
          [x0, 0.05 * s, 0],
          [x0 + spread, 0.05 * s + len1, bend * 0.45],
          [x0 + spread * 1.35, 0.05 * s + len1 + len2 * 0.72, bend * 1.6]
        ], 0.02 * s, 0.006 * s, m, g, 4, true);
      }
      return g;
    }

    // Uncanny deeply sunken eye socket with tiny pinpoint staring pupil
    function hollowEye(r, px, py, pz, parent, sclera = M.bone, pupil = M.dark, pupilScale = 0.3) {
      // Deep dark orbital recess behind the eyeball
      scl(mesh(ball(r * 1.48), M.dark, px, py, pz - r * 0.28, parent), 1.08, 1.22, 0.75);
      const g = new THREE.Group();
      g.position.set(px, py, pz);
      parent.add(g);
      mesh(ball(r), sclera, 0, 0, 0, g);
      // Tiny dead/pinpoint pupil gives instant Corpse Farm unease
      mesh(ball(r * pupilScale), pupil, 0, 0, r * 0.92, g);
      return g;
    }

    // Exposed bone rib cage wrapping around a chest
    function ribCage(yTop, h, w, d, count, parent, m = M.bone) {
      const g = new THREE.Group();
      parent.add(g);
      // Central sternum bone
      seg([0, yTop, d * 0.95], [0, yTop - h * 0.85, d * 0.72], 0.032, 0.024, m, g, 4);
      for (let i = 0; i < count; i++) {
        const t = i / Math.max(1, count - 1);
        const y = yTop - t * h;
        const k = 1 - t * 0.24;
        const ww = w * k;
        const dd = d * (1 - t * 0.14);
        for (const s of [-1, 1]) {
          chain([
            [0, y + 0.03, -dd * 0.85],
            [s * ww * 0.82, y + 0.02, -dd * 0.45],
            [s * ww, y - 0.03, dd * 0.18],
            [s * ww * 0.55, y - 0.07, dd * 0.86],
            [s * 0.02, y - 0.09, dd * 0.95]
          ], 0.026, 0.018, m, g, 4);
        }
      }
      return g;
    }

    // Jagged row of crooked splintered teeth
    function toothRow(count, span, y, z, down, h, r, parent, m = M.bone, seed = 0) {
      for (let i = 0; i < count; i++) {
        const u = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2;
        const jit = Math.sin(i * 4.3 + seed) * 0.5 + 0.5;
        const th = h * (0.65 + jit * 0.65);
        const tr = r * (0.75 + (1 - jit) * 0.35);
        const tx = u * span * 0.5;
        const tz = z + Math.cos(u * 1.4) * 0.05;
        const o = mesh(cone(tr, th, 4), m, tx, y + (down ? -th * 0.45 : th * 0.45), tz, parent);
        o.rotation.set(
          Math.sin(i * 3.1 + seed) * 0.18 + (down ? Math.PI : 0),
          i * 0.7,
          Math.cos(i * 2.7 + seed) * 0.22
        );
      }
    }

    // Gnarled creeping fleshy/soil root bursting from the ground
    function groundRoots(count, radius, height, parent, m1 = M.meat, m2 = M.soil, seed = 0) {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.sin(i * 3.7 + seed) * 0.35;
        const len = radius * (0.75 + (Math.sin(i * 2.1 + seed) * 0.5 + 0.5) * 0.65);
        const x1 = Math.cos(a) * len * 0.28;
        const z1 = Math.sin(a) * len * 0.28;
        const x2 = Math.cos(a + 0.22) * len * 0.68;
        const z2 = Math.sin(a + 0.22) * len * 0.68;
        const x3 = Math.cos(a - 0.12) * len;
        const z3 = Math.sin(a - 0.12) * len;
        chain([
          [x1, height * (0.6 + (i % 2) * 0.35), z1],
          [x2, height * 0.25, z2],
          [x3, 0.02, z3]
        ], 0.11 + (i % 3) * 0.03, 0.02, i % 3 === 0 ? m2 : m1, parent, 4, true);
      }
    }

    // Dangling cocoon / severed flesh sack on a tendon
    function hangingMeat(top, drop, size, parent, m = M.skin) {
      const bot = [top[0], top[1] - drop, top[2]];
      seg(top, bot, 0.018, 0.014, M.meat, parent, 4);
      scl(mesh(ball(size), m, bot[0], bot[1] - size * 0.6, bot[2], parent), 0.8, 1.35, 0.85);
      mesh(ball(size * 0.45), M.meat, bot[0] + size * 0.25, bot[1] - size * 1.15, bot[2], parent);
    }

    function lookAtTarget(eyes, targetPos) {
      if (!targetPos) return;
      for (const e of eyes) e.lookAt(targetPos);
    }

    const catalog = [];
    function register(id, category, name, desc, builder) {
      catalog.push({ id, category, name, desc, build: builder });
    }

    // =========================================================================
    // PEOPLE / CULTISTS — CORPSE FARM BODY-HORROR REWORK
    // =========================================================================

    register(
      'brother',
      'person',
      'Младший брат',
      'Истощённый горбатый жнец с рваным мешком на лице, проступившими рёбрами, когтистыми руками и длинной косой.',
      () => {
        const g = new THREE.Group();
        const body = new THREE.Group();
        g.add(body);

        // Roots & muddy tatters gripping ankles
        groundRoots(5, 0.52, 0.28, g, M.soil, M.meat, 1);

        // Thin bowed legs & dirty wraps
        for (const s of [-1, 1]) {
          chain([
            [s * 0.14, 0.86, -0.04],
            [s * 0.19, 0.44, 0.05],
            [s * 0.16, 0.06, 0.02]
          ], 0.085, 0.055, M.dark, body, 5);
          mesh(box(0.13, 0.09, 0.28), M.soil, s * 0.16, 0.045, 0.1, body);
        }

        // Tattered jagged robe skirt (asymmetrical torn strips)
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const rTop = 0.22;
          const rBot = 0.42 + (i % 2) * 0.08;
          const hBot = 0.14 + ((i * 3) % 4) * 0.07;
          seg(
            [Math.cos(a) * rTop, 1.05, Math.sin(a) * rTop * 0.82 - 0.02],
            [Math.cos(a) * rBot, hBot, Math.sin(a) * rBot * 0.9],
            0.12, 0.09, i % 3 === 0 ? M.meat : M.dark, body, 4
          );
        }

        // Curved gaunt spine & narrow hunched torso
        chain([[0, 0.95, -0.04], [0, 1.28, -0.09], [0, 1.62, 0.08], [0, 1.84, 0.22]], 0.16, 0.07, M.skin, body, 5);
        // Dark hollow tattered chest cloth with exposed meat + bones
        scl(mesh(ball(0.27), M.dark, 0, 1.38, -0.01, body), 1.0, 1.35, 0.72);
        scl(mesh(ball(0.17), M.meat, 0, 1.42, 0.14, body), 0.9, 1.1, 0.55);
        ribCage(1.56, 0.38, 0.24, 0.21, 3, body, M.bone);
        // Protruding vertebrae along hunched back
        for (let i = 0; i < 5; i++) {
          const t = i / 4;
          rot(mesh(cone(0.036, 0.14, 4), M.bone, 0, 1.15 + t * 0.52, -0.23 + Math.sin(t * 2) * 0.05, body), -1.35, 0, 0);
        }
        // Slumped bony shoulder blades
        seg([-0.36, 1.56, 0.04], [0.36, 1.56, 0.04], 0.08, 0.08, M.dark, body, 5);
        mesh(ball(0.11), M.dark, -0.36, 1.54, 0.04, body);
        mesh(ball(0.11), M.dark, 0.36, 1.54, 0.04, body);

        // Tilted gaunt neck + wet bloodied burlap hood-head
        const head = new THREE.Group();
        head.position.set(0.02, 1.9, 0.25);
        body.add(head);
        scl(mesh(ball(0.24), M.skin, 0, 0, 0, head), 0.84, 1.24, 0.92);
        // Hanging ragged hood shell & crooked point
        chain([
          [0, 0.14, -0.04],
          [-0.02, 0.36, -0.14],
          [-0.06, 0.56, -0.34]
        ], 0.28, 0.03, M.dark, head, 5, true);
        // Back drape of hood
        rot(mesh(box(0.46, 0.44, 0.14), M.dark, 0, -0.04, -0.17, head), 0.28, 0, 0);
        // Torn bloody lower face & sewn gaping mouth
        scl(mesh(ball(0.16), M.meat, 0, -0.15, 0.12, head), 0.95, 0.72, 0.72);
        toothRow(5, 0.2, -0.11, 0.21, true, 0.065, 0.018, head, M.bone, 2);
        toothRow(4, 0.16, -0.22, 0.2, false, 0.06, 0.017, head, M.bone, 5);
        // Deep hollow eye sockets with tiny dead pinpoint pupils
        const eL = hollowEye(0.056, -0.085, 0.04, 0.2, head, M.bone, M.dark, 0.28);
        const eR = hollowEye(0.048, 0.09, 0.02, 0.2, head, M.bone, M.dark, 0.26);

        // Left long crooked arm reaching down with claws
        const armL = new THREE.Group();
        armL.position.set(-0.36, 1.54, 0.04);
        body.add(armL);
        chain([[0, 0, 0], [-0.1, -0.42, 0.12], [-0.04, -0.82, 0.28]], 0.072, 0.042, M.skin, armL, 5);
        clawHand([-0.04, -0.82, 0.28], [0.1, -0.9, 0.4], 1.15, M.bone, armL, 4);

        // Right arm gripping long brutal harvest scythe
        const armR = new THREE.Group();
        armR.position.set(0.36, 1.54, 0.04);
        body.add(armR);
        chain([[0, 0, 0], [0.16, -0.34, 0.2], [0.06, -0.58, 0.46]], 0.074, 0.044, M.dark, armR, 5);
        clawHand([0.06, -0.58, 0.46], [-0.2, -0.1, 0.8], 1.0, M.skin, armR, 4);

        const scythe = new THREE.Group();
        scythe.position.set(0.04, -0.56, 0.48);
        rot(scythe, 0.18, 0.22, 0.28);
        armR.add(scythe);
        // Crooked wooden/bone shaft
        chain([[0, -0.95, -0.1], [0.03, 0.0, 0.0], [-0.04, 1.05, 0.08]], 0.04, 0.03, M.soil, scythe, 4);
        // Bloody wrap at top
        mesh(box(0.14, 0.18, 0.14), M.meat, -0.04, 0.98, 0.07, scythe);
        // Long jagged curved bone blade
        chain([
          [-0.04, 1.02, 0.08],
          [-0.36, 1.18, 0.14],
          [-0.78, 1.12, 0.2],
          [-1.12, 0.86, 0.22]
        ], 0.075, 0.012, M.bone, scythe, 4, true);
        // Dried blood edge strip
        chain([
          [-0.14, 0.98, 0.1],
          [-0.44, 1.09, 0.16],
          [-0.8, 1.03, 0.22]
        ], 0.025, 0.01, M.meat, scythe, 3);

        const eyes = [eL, eR];
        return {
          group: g,
          meta: { tris: countTris(g) },
          update(t, target) {
            body.position.y = Math.sin(t * 2.0) * 0.025;
            // Subtle uncanny head tilt/twitch
            const twitch = Math.sin(t * 11) > 0.92 ? 0.12 : 0;
            head.rotation.set(0.12 + Math.sin(t * 2.0) * 0.06, Math.sin(t * 0.9) * 0.18, -0.22 + twitch);
            armL.rotation.x = Math.sin(t * 1.8) * 0.08;
            armR.rotation.x = -Math.sin(t * 1.8) * 0.06;
            lookAtTarget(eyes, target);
          }
        };
      }
    );

    register(
      'elder',
      'person',
      'Старший брат',
      'Пугающе высокий худой пастырь плоти с открытой грудной клеткой, сердцем внутри, терновым венцом и посохом-виселицей.',
      () => {
        const g = new THREE.Group();
        const body = new THREE.Group();
        g.add(body);

        // Creeping dark roots anchoring the long cloak
        groundRoots(6, 0.65, 0.35, g, M.dark, M.meat, 4);

        // Long tattered skeletal robe hem
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          seg(
            [Math.cos(a) * 0.2, 1.9, Math.sin(a) * 0.18],
            [Math.cos(a) * (0.48 + (i % 2) * 0.1), 0.05 + (i % 3) * 0.05, Math.sin(a) * 0.44],
            0.13, 0.1, i % 4 === 0 ? M.soil : M.dark, body, 4
          );
        }

        // Impossibly gaunt elongated torso with exposed hollow ribcage & pulsing heart
        chain([[0, 1.2, -0.02], [0, 2.0, -0.08], [0, 2.65, 0.04], [0, 3.02, 0.12]], 0.11, 0.06, M.bone, body, 5);
        scl(mesh(ball(0.28), M.dark, 0, 2.22, -0.1, body), 1.0, 1.55, 0.55);
        const heart = scl(mesh(ball(0.16), M.meat, 0, 2.22, 0.06, body), 0.85, 1.25, 0.85);
        ribCage(2.5, 0.64, 0.31, 0.24, 5, body, M.bone);
        // Hanging ragged meat stole
        seg([-0.24, 2.62, 0.18], [-0.2, 0.68, 0.32], 0.065, 0.04, M.meat, body, 4);
        seg([0.24, 2.62, 0.18], [0.22, 0.82, 0.3], 0.065, 0.04, M.meat, body, 4);
        // Wide hunched shoulder frame with upward bone spikes
        seg([-0.54, 2.62, 0.02], [0.54, 2.62, 0.02], 0.08, 0.08, M.dark, body, 5);
        for (const s of [-1, 1]) {
          chain([
            [s * 0.46, 2.62, 0],
            [s * 0.62, 2.84, -0.06],
            [s * 0.58, 3.16, -0.12]
          ], 0.075, 0.015, M.bone, body, 4, true);
        }

        // Flayed stretched skull-head + thorny dead-branch harvest crown
        const head = new THREE.Group();
        head.position.set(0, 3.12, 0.14);
        body.add(head);
        scl(mesh(ball(0.24), M.skin, 0, 0, 0, head), 0.78, 1.38, 0.88);
        // Elongated lipless jaw
        scl(mesh(ball(0.14), M.bone, 0, -0.22, 0.1, head), 0.85, 1.15, 0.8);
        toothRow(5, 0.16, -0.16, 0.2, true, 0.085, 0.016, head, M.bone, 1);
        const eL = hollowEye(0.052, -0.08, 0.07, 0.19, head, M.bone, M.meat, 0.32);
        const eR = hollowEye(0.052, 0.08, 0.07, 0.19, head, M.bone, M.meat, 0.32);
        // Dried blood tears running down cheeks
        seg([-0.08, 0.02, 0.2], [-0.09, -0.18, 0.2], 0.018, 0.008, M.dark, head, 3);
        seg([0.08, 0.02, 0.2], [0.09, -0.22, 0.19], 0.018, 0.008, M.dark, head, 3);
        // High jagged antler/thorn miter crown
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const tall = i % 2 === 0 ? 0.92 : 0.62;
          chain([
            [Math.cos(a) * 0.16, 0.2, Math.sin(a) * 0.16 - 0.02],
            [Math.cos(a) * 0.28, 0.2 + tall * 0.55, Math.sin(a) * 0.28 - 0.06],
            [Math.cos(a) * 0.12, 0.2 + tall, Math.sin(a) * 0.12 - 0.08]
          ], 0.042, 0.009, i % 2 ? M.dark : M.bone, head, 4, true);
        }

        // Left skeletal blessing arm hanging low with huge elongated claws
        const armL = new THREE.Group();
        armL.position.set(-0.52, 2.6, 0.02);
        body.add(armL);
        chain([[0, 0, 0], [-0.14, -0.58, 0.16], [-0.08, -1.16, 0.36]], 0.068, 0.036, M.bone, armL, 4);
        clawHand([-0.08, -1.16, 0.36], [0.1, -0.95, 0.35], 1.35, M.bone, armL, 4);

        // Right arm + crooked gallows-staff with dangling severed flesh-head lantern
        const armR = new THREE.Group();
        armR.position.set(0.52, 2.6, 0.02);
        body.add(armR);
        chain([[0, 0, 0], [0.18, -0.46, 0.14], [0.22, -0.82, 0.34]], 0.068, 0.038, M.dark, armR, 4);
        clawHand([0.22, -0.82, 0.34], [0, 0, 1], 1.1, M.skin, armR, 4);

        const staff = new THREE.Group();
        staff.position.set(0.24, -0.8, 0.36);
        armR.add(staff);
        chain([
          [0, -1.8, -0.15],
          [0.05, -0.5, -0.05],
          [-0.03, 0.85, 0.02],
          [0.08, 1.85, 0.06],
          [0.52, 2.02, 0.12]
        ], 0.05, 0.025, M.bone, staff, 5, true);
        // Dangling severed head lantern swaying from gallows tip
        const lantern = new THREE.Group();
        lantern.position.set(0.5, 1.98, 0.12);
        staff.add(lantern);
        seg([0, 0, 0], [0, -0.52, 0], 0.018, 0.015, M.meat, lantern, 4);
        scl(mesh(ball(0.22), M.skin, 0, -0.68, 0, lantern), 0.9, 1.15, 0.9);
        const lEyeL = hollowEye(0.05, -0.07, -0.64, 0.18, lantern, M.bone, M.dark, 0.35);
        const lEyeR = hollowEye(0.05, 0.07, -0.64, 0.18, lantern, M.bone, M.dark, 0.35);
        toothRow(4, 0.14, -0.8, 0.15, true, 0.06, 0.018, lantern, M.bone, 7);

        const eyes = [eL, eR, lEyeL, lEyeR];
        return {
          group: g,
          meta: { tris: countTris(g) },
          update(t, target) {
            const hb = 1 + Math.pow(Math.sin(t * 2.4) * 0.5 + 0.5, 4) * 0.22;
            heart.scale.set(0.85 * hb, 1.25 * hb, 0.85 * hb);
            body.rotation.z = Math.sin(t * 0.8) * 0.025;
            head.rotation.y = Math.sin(t * 0.7) * 0.2;
            head.rotation.z = Math.sin(t * 1.1) * 0.08;
            lantern.rotation.z = Math.sin(t * 1.9) * 0.16;
            lantern.rotation.x = Math.cos(t * 1.3) * 0.1;
            lookAtTarget(eyes, target);
          }
        };
      }
    );

    register(
      'butcher',
      'person',
      'Резник',
      'Грузный свежеватель с горбом, крюками в плечах, зашитым брюхом, костяной маской-пастью и мясным крюком вместо руки.',
      () => {
        const g = new THREE.Group();
        const body = new THREE.Group();
        g.add(body);

        // Heavy bowed legs & meaty stump boots
        for (const s of [-1, 1]) {
          chain([
            [s * 0.24, 0.85, 0],
            [s * 0.31, 0.42, 0.04],
            [s * 0.26, 0.06, 0.02]
          ], 0.17, 0.12, M.dark, body, 5);
          mesh(box(0.24, 0.12, 0.34), M.soil, s * 0.26, 0.06, 0.08, body);
        }

        // Hulking slumped fleshy barrel torso
        scl(mesh(ball(0.56), M.skin, 0, 1.32, -0.02, body), 1.05, 1.18, 0.88);
        // Stitched chest seam with bone pins
        seg([0, 0.96, 0.48], [0, 1.68, 0.42], 0.055, 0.05, M.meat, body, 4);
        for (let i = 0; i < 5; i++) {
          const y = 1.02 + i * 0.14;
          seg([-0.14, y, 0.47 - i * 0.01], [0.14, y + 0.02, 0.47 - i * 0.01], 0.016, 0.016, M.bone, body, 3);
        }
        // Heavy blood-drenched leather/meat apron draped over bloated belly
        rot(mesh(box(0.76, 0.92, 0.1), M.meat, 0, 0.92, 0.44, body), 0.12, 0, 0);
        rot(mesh(box(0.68, 0.24, 0.09), M.dark, 0, 0.46, 0.48, body), 0.16, 0, 0);
        // Waist strap wrapping belly
        rot(mesh(torus(0.5, 0.045, 4, 10), M.dark, 0, 1.32, 0.02, body), Math.PI / 2, 0, 0);
        // Dripping meat strips along apron bottom
        for (let i = -2; i <= 2; i++) {
          seg([i * 0.15, 0.42, 0.5], [i * 0.16, 0.22 - (Math.abs(i) % 2) * 0.08, 0.52], 0.055, 0.025, M.meat, body, 4);
        }
        // Massive meat hump & protruding dorsal spine + hooks stabbed into shoulders
        scl(mesh(ball(0.42), M.meat, 0, 1.68, -0.26, body), 1.15, 0.95, 0.88);
        for (let i = 0; i < 4; i++) {
          rot(mesh(cone(0.055, 0.26, 4), M.bone, 0, 1.2 + i * 0.22, -0.58 + i * 0.06, body), -1.25, 0, 0);
        }
        for (const s of [-1, 1]) {
          // Stabbed curved bone meat hooks rising out of shoulders
          chain([
            [s * 0.48, 1.72, -0.05],
            [s * 0.56, 2.08, -0.14],
            [s * 0.4, 2.26, 0.02],
            [s * 0.28, 2.1, 0.14]
          ], 0.048, 0.012, M.bone, body, 4, true);
        }

        // Low sunk-in flayed head with jawless bone tooth-grill mask
        const head = new THREE.Group();
        head.position.set(0, 1.88, 0.28);
        body.add(head);
        scl(mesh(ball(0.28), M.skin, 0, 0, 0, head), 1.0, 1.06, 0.95);
        // Bloody skin hood flap draped over brow
        scl(mesh(ball(0.3), M.meat, 0, 0.08, -0.06, head), 1.04, 0.78, 1.0);
        // Open dark jaw cavity + brutal teeth grill
        mesh(box(0.32, 0.24, 0.14), M.dark, 0, -0.12, 0.22, head);
        toothRow(6, 0.26, -0.02, 0.28, true, 0.12, 0.024, head, M.bone, 3);
        toothRow(5, 0.24, -0.22, 0.27, false, 0.1, 0.022, head, M.bone, 8);
        const eL = hollowEye(0.056, -0.1, 0.09, 0.24, head, M.bone, M.meat, 0.34);
        const eR = hollowEye(0.068, 0.11, 0.07, 0.23, head, M.bone, M.dark, 0.3);

        // Left arm ends in a vicious impaling meat-hook with dangling flesh chunk
        const armL = new THREE.Group();
        armL.position.set(-0.62, 1.56, 0.02);
        body.add(armL);
        chain([[0, 0, 0], [-0.16, -0.44, 0.14], [-0.1, -0.84, 0.28]], 0.14, 0.09, M.skin, armL, 5);
        // Bloody stump collar
        mesh(ball(0.11), M.meat, -0.1, -0.84, 0.28, armL);
        chain([
          [-0.1, -0.84, 0.28],
          [-0.12, -1.16, 0.34],
          [-0.08, -1.26, 0.56],
          [-0.04, -1.08, 0.68]
        ], 0.045, 0.012, M.bone, armL, 4, true);
        hangingMeat([-0.08, -1.24, 0.54], 0.22, 0.14, armL, M.meat);

        // Right thick arm swinging a brutal jagged bone cleaver
        const armR = new THREE.Group();
        armR.position.set(0.62, 1.56, 0.04);
        body.add(armR);
        chain([[0, 0, 0], [0.16, -0.4, 0.18], [0.1, -0.76, 0.42]], 0.145, 0.095, M.skin, armR, 5);
        clawHand([0.1, -0.76, 0.42], [0, -0.1, 0.9], 1.35, M.meat, armR, 4);
        const cleaver = new THREE.Group();
        cleaver.position.set(0.1, -0.74, 0.48);
        rot(cleaver, -0.25, 0, -0.14);
        armR.add(cleaver);
        seg([0, -0.12, 0], [0, 0.32, 0.02], 0.05, 0.045, M.soil, cleaver, 4);
        mesh(box(0.05, 0.96, 0.36), M.bone, 0, 0.78, 0.16, cleaver);
        mesh(box(0.06, 0.92, 0.09), M.meat, 0, 0.78, 0.32, cleaver);
        // Serrated spine notches
        for (let i = 0; i < 4; i++) {
          rot(mesh(cone(0.055, 0.16, 4), M.bone, 0, 0.46 + i * 0.22, -0.05, cleaver), -Math.PI / 2, 0, 0);
        }

        const eyes = [eL, eR];
        return {
          group: g,
          meta: { tris: countTris(g) },
          update(t, target) {
            const b = Math.sin(t * 1.7);
            body.position.y = b * 0.025;
            body.rotation.x = 0.06 + b * 0.03;
            armR.rotation.x = Math.sin(t * 1.7 + 0.4) * 0.16 - 0.1;
            armL.rotation.x = -b * 0.09;
            head.rotation.y = Math.sin(t * 0.65) * 0.14;
            lookAtTarget(eyes, target);
          }
        };
      }
    );

    register(
      'penitent',
      'person',
      'Гниющий паломник',
      'Заражённый «урожай»: скрученный пополам человек с корнем вместо ноги, гнойными наростами и вывернутой челюстью.',
      () => {
        const g = new THREE.Group();
        const body = new THREE.Group();
        g.add(body);

        // One gnarled skin leg + one mutated branching root-leg
        chain([[-0.18, 0.88, -0.06], [-0.26, 0.45, 0.08], [-0.18, 0.04, 0.04]], 0.075, 0.042, M.skin, body, 5);
        clawHand([-0.18, 0.04, 0.04], [0, -0.1, 1], 0.9, M.bone, body, 3);
        chain([[0.18, 0.84, -0.04], [0.3, 0.42, -0.08], [0.22, 0.02, 0.1]], 0.11, 0.04, M.rot, body, 5);
        chain([[0.28, 0.36, -0.06], [0.46, 0.1, -0.14]], 0.06, 0.015, M.rot, body, 4, true);

        // Horribly bent-over spine like a dying stalk
        chain([
          [0, 0.84, -0.06],
          [0.02, 1.18, 0.08],
          [0.04, 1.4, 0.34],
          [0.06, 1.38, 0.66]
        ], 0.16, 0.08, M.skin, body, 5);
        ribCage(1.36, 0.46, 0.22, 0.18, 4, body, M.bone);
        // Bursting infected rot pustules & sprouts erupting from cracked back
        mesh(ball(0.24), M.rot, -0.14, 1.44, 0.04, body);
        mesh(ball(0.18), M.rot, 0.2, 1.38, 0.22, body);
        mesh(ball(0.15), M.meat, 0.02, 1.56, 0.18, body);
        chain([[-0.12, 1.5, 0.02], [-0.28, 1.88, -0.1], [-0.18, 2.15, -0.22]], 0.055, 0.012, M.rot, body, 4, true);
        chain([[0.16, 1.46, 0.16], [0.34, 1.82, 0.08]], 0.048, 0.012, M.bone, body, 4, true);

        // Head twisted sideways with gaping dislocated jaw
        const head = new THREE.Group();
        head.position.set(0.08, 1.36, 0.72);
        rot(head, 0.1, 0.05, 0.58);
        body.add(head);
        scl(mesh(ball(0.25), M.rot, 0, 0, 0, head), 0.9, 1.18, 1.0);
        // Tattered hanging jaw with needle teeth
        mesh(box(0.26, 0.28, 0.18), M.dark, 0, -0.22, 0.12, head);
        rot(mesh(box(0.28, 0.14, 0.22), M.meat, 0.04, -0.34, 0.16, head), 0.4, 0, -0.22);
        toothRow(5, 0.2, -0.1, 0.22, true, 0.1, 0.016, head, M.bone, 4);
        toothRow(4, 0.18, -0.3, 0.24, false, 0.08, 0.016, head, M.bone, 9);
        const eL = hollowEye(0.095, -0.09, 0.06, 0.18, head, M.bone, M.dark, 0.24);
        const eR = hollowEye(0.044, 0.11, 0.02, 0.21, head, M.bone, M.meat, 0.36);

        // Two long dragging spindly multi-jointed clawed arms
        const armL = new THREE.Group();
        armL.position.set(-0.22, 1.32, 0.36);
        body.add(armL);
        chain([[0, 0, 0], [-0.14, -0.56, 0.18], [-0.08, -1.16, 0.32]], 0.062, 0.032, M.skin, armL, 4);
        clawHand([-0.08, -1.16, 0.32], [0.05, -0.95, 0.45], 1.3, M.bone, armL, 4);

        const armR = new THREE.Group();
        armR.position.set(0.24, 1.32, 0.34);
        body.add(armR);
        chain([[0, 0, 0], [0.16, -0.54, 0.14], [0.1, -1.08, 0.28]], 0.062, 0.032, M.rot, armR, 4);
        clawHand([0.1, -1.08, 0.28], [-0.05, -0.9, 0.45], 1.25, M.meat, armR, 4);

        const eyes = [eL, eR];
        return {
          group: g,
          meta: { tris: countTris(g) },
          update(t, target) {
            body.position.y = Math.abs(Math.sin(t * 4.4)) * 0.05;
            const jerk = Math.sin(t * 19) * 0.035;
            head.position.x = 0.08 + jerk;
            head.rotation.z = 0.58 + Math.sin(t * 13) * 0.14;
            armL.rotation.x = Math.sin(t * 4.4) * 0.22;
            armR.rotation.x = -Math.sin(t * 4.4) * 0.18;
            lookAtTarget(eyes, target);
          }
        };
      }
    );

    register(
      'offering',
      'person',
      'Приношение',
      'Человек-«урожай», вросший в дышащую землю, распятый на крестовине и с пропитанным кровью мешком на голове.',
      () => {
        const g = new THREE.Group();

        // Mound of pulsing fleshy soil + roots climbing up the body
        scl(mesh(ball(0.76), M.soil, 0, 0.08, 0, g), 1.2, 0.38, 1.1);
        groundRoots(7, 0.92, 0.62, g, M.meat, M.soil, 2);

        const body = new THREE.Group();
        g.add(body);

        // Wooden/bone scarecrow stake impaled behind spine
        seg([0, 0.1, -0.24], [0, 2.28, -0.2], 0.09, 0.068, M.soil, body, 5);
        seg([-0.92, 1.38, -0.18], [0.92, 1.34, -0.18], 0.072, 0.068, M.soil, body, 5);
        // Meat ropes binding wrists to crossbar
        mesh(torus(0.085, 0.025, 4, 7), M.meat, -0.64, 1.37, -0.12, body);
        mesh(torus(0.085, 0.025, 4, 7), M.meat, 0.64, 1.35, -0.12, body);

        // Half-buried kneeling gaunt torso
        chain([[0, 0.18, 0.04], [0, 0.85, 0.02], [0, 1.38, 0.06]], 0.2, 0.15, M.skin, body, 5);
        scl(mesh(ball(0.26), M.meat, 0, 0.96, 0.04, body), 0.95, 1.2, 0.72);
        ribCage(1.24, 0.52, 0.28, 0.22, 4, body, M.bone);
        // Dark rope bindings around ribs & waist
        for (let i = 0; i < 3; i++) {
          rot(mesh(torus(0.28 - i * 0.02, 0.028, 4, 9), M.dark, 0, 0.45 + i * 0.24, 0.03, body), Math.PI / 2 + 0.1, 0, 0);
        }

        // Stretched bound arms lashed out to the crossbar
        for (const s of [-1, 1]) {
          chain([[s * 0.24, 1.3, 0.04], [s * 0.46, 1.35, -0.06], [s * 0.68, 1.36, -0.12]], 0.065, 0.042, M.skin, body, 4);
          clawHand([s * 0.68, 1.36, -0.12], [s * 0.7, -0.4, 0.3], 1.1, M.skin, body, 4);
        }

        // Sagging blood-soaked burlap sack head (high contrast bone color vs dark ground!)
        const head = new THREE.Group();
        head.position.set(0, 1.62, 0.12);
        body.add(head);
        scl(mesh(ball(0.29), M.bone, 0, 0, 0, head), 0.88, 1.22, 0.94);
        // Twisted pinched sack tip
        chain([[0, 0.26, -0.02], [-0.04, 0.46, -0.12], [0.04, 0.62, -0.18]], 0.12, 0.02, M.bone, head, 4, true);
        // Dark choke rope around neck
        rot(mesh(torus(0.18, 0.038, 4, 8), M.dark, 0, -0.26, 0, head), Math.PI / 2, 0, 0);
        // Wet spreading meat bloodstain across mouth
        scl(mesh(ball(0.17), M.meat, 0.02, -0.08, 0.17, head), 1.05, 0.85, 0.6);
        // Terrified staring eyes peering out of ripped dark eye holes
        const eL = hollowEye(0.052, -0.085, 0.07, 0.23, head, M.bone, M.dark, 0.3);
        const eR = hollowEye(0.052, 0.085, 0.06, 0.23, head, M.bone, M.dark, 0.3);

        const eyes = [eL, eR];
        return {
          group: g,
          meta: { tris: countTris(g) },
          update(t, target) {
            body.rotation.z = Math.sin(t * 2.2) * 0.03;
            body.position.x = Math.sin(t * 26) * 0.008;
            head.rotation.x = 0.22 + Math.sin(t * 2.5) * 0.08;
            head.rotation.y = Math.sin(t * 1.1) * 0.18;
            lookAtTarget(eyes, target);
          }
        };
      }
    );

    // =========================================================================
    // GODS / IDOLS — MONUMENTAL CORPSE FARM HORROR REWORK
    // =========================================================================

    register(
      'hungryGod',
      'god',
      'Голодный Бог',
      'Огромный дышащий алтарь-чудовище: разверстая пасть с рядами клыков, рога из костей, тяжёлая надбровная дуга и свисающая плоть.',
      () => {
        const g = new THREE.Group();

        // Cracked soil-and-bone mound erupting around dark altar
        scl(mesh(ball(2.2), M.soil, 0, 0.2, 0, g), 1.18, 0.32, 0.92);
        groundRoots(10, 2.85, 1.35, g, M.meat, M.soil, 5);

        const core = new THREE.Group();
        core.position.set(0, 2.25, -0.1);
        g.add(core);

        // Massive hunched fleshy skull-torso
        scl(mesh(ball(1.72), M.meat, 0, 0.35, -0.15, core), 1.18, 1.05, 0.95);
        // Thick hunched spine-arch backing
        chain([
          [0, -1.65, -0.95],
          [0, 0.1, -1.55],
          [0, 1.75, -0.75],
          [0, 2.15, 0.35]
        ], 0.65, 0.32, M.dark, core, 6);
        // Heavy protruding bone shoulder horns / crown arches
        for (const s of [-1, 1]) {
          chain([
            [s * 1.25, 1.0, -0.25],
            [s * 1.95, 2.15, -0.45],
            [s * 1.55, 3.35, 0.12]
          ], 0.28, 0.04, M.bone, core, 5, true);
          chain([
            [s * 1.45, 0.35, 0.35],
            [s * 2.15, 0.85, 0.75],
            [s * 2.05, 1.75, 0.95]
          ], 0.18, 0.03, M.bone, core, 4, true);
        }

        // Deep gaping black abyssal gullet
        scl(mesh(ball(1.18), M.dark, 0, -0.35, 0.92, core), 1.18, 0.82, 0.68);
        // Fleshy animated upper & lower jaw-flaps lined with splintered bone fangs
        const upperJaw = new THREE.Group();
        upperJaw.position.set(0, 0.15, 1.28);
        core.add(upperJaw);
        seg([-1.35, 0.08, -0.1], [0, 0.16, 0.24], 0.26, 0.24, M.meat, upperJaw, 5);
        seg([0, 0.16, 0.24], [1.35, 0.08, -0.1], 0.24, 0.26, M.meat, upperJaw, 5);
        toothRow(9, 2.35, -0.05, 0.28, true, 0.68, 0.14, upperJaw, M.bone, 1);

        const lowerJaw = new THREE.Group();
        lowerJaw.position.set(0, -0.92, 1.22);
        core.add(lowerJaw);
        seg([-1.28, -0.04, -0.15], [0, -0.1, 0.26], 0.28, 0.25, M.skin, lowerJaw, 5);
        seg([0, -0.1, 0.26], [1.28, -0.04, -0.15], 0.25, 0.28, M.skin, lowerJaw, 5);
        toothRow(8, 2.2, 0.06, 0.28, false, 0.62, 0.13, lowerJaw, M.bone, 4);
        // Hanging fleshy tendrils / drool cords beneath lower jaw
        for (let i = -2; i <= 2; i++) {
          hangingMeat([i * 0.42, -0.18, 0.16], 0.45 + Math.abs(i) * 0.12, 0.11, lowerJaw, M.meat);
        }

        // Heavy brow ridge sheltering giant deeply sunken staring eye
        chain([
          [-1.2, 1.15, 0.95],
          [-0.45, 1.62, 1.38],
          [0.45, 1.62, 1.38],
          [1.2, 1.15, 0.95]
        ], 0.26, 0.26, M.skin, core, 5);
        const bigEye = hollowEye(0.58, 0, 1.05, 1.26, core, M.bone, M.dark, 0.28);
        const e1 = hollowEye(0.22, -1.15, 0.78, 1.08, core, M.bone, M.meat, 0.36);
        const e2 = hollowEye(0.2, 1.18, 0.82, 1.04, core, M.bone, M.meat, 0.36);
        const e3 = hollowEye(0.15, -0.78, 1.68, 0.78, core, M.bone, M.dark, 0.32);
        const e4 = hollowEye(0.16, 0.8, 1.65, 0.8, core, M.bone, M.dark, 0.32);

        const eyes = [bigEye, e1, e2, e3, e4];
        return {
          group: g,
          meta: { tris: countTris(g) },
          update(t, target) {
            const heave = Math.sin(t * 1.9);
            core.scale.set(1 + heave * 0.04, 1 - heave * 0.03, 1 + heave * 0.05);
            const open = (Math.sin(t * 2.6) * 0.5 + 0.5) * 0.34;
            upperJaw.position.y = 0.15 + open * 0.45;
            lowerJaw.position.y = -0.92 - open * 0.85;
            lowerJaw.rotation.x = open * 0.35;
            lookAtTarget(eyes, target);
          }
        };
      }
    );

    register(
      'eyeMatriarch',
      'god',
      'Всевидящее Око',
      'Изуродованный мясной серафим: гигантское глазное яблоко в когтистых костяных крыльях-рёбрах со свисающим позвоночником.',
      () => {
        const g = new THREE.Group();

        // Dark pool of roots on the ground
        scl(mesh(ball(1.1), M.soil, 0, 0.06, 0, g), 1.3, 0.25, 1.3);
        groundRoots(7, 1.75, 0.45, g, M.meat, M.dark, 3);

        // Long sinuous fleshy spine-tail anchoring floating body to the dirt
        const spine = chain([
          [0, 0.1, 0],
          [0.24, 0.9, -0.18],
          [-0.18, 1.85, 0.1],
          [0, 2.75, 0]
        ], 0.28, 0.11, M.meat, g, 5);

        const body = new THREE.Group();
        body.position.set(0, 3.05, 0);
        g.add(body);

        // Giant bloodshot eyeball with torn fleshy socket eyelids
        const mainEye = new THREE.Group();
        body.add(mainEye);
        mesh(ball(0.95), M.bone, 0, 0, 0, mainEye);
        // Blood iris + razor vertical slit pupil
        scl(mesh(ball(0.42), M.meat, 0, 0, 0.72, mainEye), 1, 1, 0.45);
        mesh(box(0.11, 0.74, 0.12), M.dark, 0, 0, 0.91, mainEye);
        // Torn upper & lower skin eyelids gripping the orb
        chain([[-1.0, 0.15, 0.1], [-0.45, 0.98, 0.35], [0.45, 0.98, 0.35], [1.0, 0.15, 0.1]], 0.18, 0.18, M.meat, body, 5);
        chain([[-1.0, -0.15, 0.1], [-0.45, -0.96, 0.35], [0.45, -0.96, 0.35], [1.0, -0.15, 0.1]], 0.16, 0.16, M.skin, body, 5);

        // 4 asymmetrical clawed skeletal rib-wings spreading menacingly
        const wings = [];
        for (const s of [-1, 1]) {
          for (const [yOff, span, lift, zOff] of [[0.45, 2.55, 1.5, -0.25], [-0.35, 2.15, 0.45, -0.45]]) {
            const w = new THREE.Group();
            body.add(w);
            chain([
              [s * 0.7, yOff, zOff],
              [s * span * 0.62, yOff + lift * 0.68, zOff - 0.15],
              [s * span, yOff + lift * 0.42, zOff + 0.38]
            ], 0.14, 0.03, M.bone, w, 4, true);
            // Jagged drooping feather-ribs / meat tendons off each wing
            for (let k = 1; k <= 3; k++) {
              const t = k / 3.5;
              const bx = s * (0.7 + (span - 0.7) * t);
              const by = yOff + lift * (t < 0.6 ? t : 0.6 - (t - 0.6) * 0.35);
              seg([bx, by, zOff], [bx - s * 0.15, by - 0.85 - k * 0.12, zOff + 0.1], 0.055, 0.012, k % 2 ? M.bone : M.meat, w, 4);
            }
            wings.push({ w, s, lift });
          }
        }

        // Orbiting jagged twisted tendon-halo with tiny staring eyes (flat XZ ring around orb)
        const halo = new THREE.Group();
        body.add(halo);
        rot(mesh(torus(1.52, 0.075, 4, 12), M.bone, 0, 0, 0, halo), Math.PI / 2, 0, 0);
        const haloEyes = [];
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          haloEyes.push(hollowEye(0.16, Math.cos(a) * 1.52, 0.08, Math.sin(a) * 1.52, halo, M.bone, M.dark, 0.32));
        }

        // Dangling optic cords underneath
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          hangingMeat([Math.cos(a) * 0.55, -0.82, Math.sin(a) * 0.55], 0.85 + (i % 2) * 0.35, 0.12, body, i % 2 ? M.meat : M.skin);
        }

        const eyes = [mainEye, ...haloEyes];
        return {
          group: g,
          meta: { tris: countTris(g) },
          update(t, target) {
            body.position.y = 3.05 + Math.sin(t * 1.6) * 0.2;
            spine.rotation.y = Math.sin(t * 0.9) * 0.08;
            // Tilted orbital ring around the eyeball (never blocks vertical pupil)
            halo.rotation.set(0.32 + Math.sin(t * 0.7) * 0.12, t * 0.48, 0.16 + Math.cos(t * 0.5) * 0.14);
            for (const item of wings) {
              item.w.rotation.z = Math.sin(t * 1.6 + item.lift) * 0.09 * item.s;
            }
            lookAtTarget(eyes, target);
          }
        };
      }
    );

    register(
      'rotDeity',
      'god',
      'Чумной Бог',
      'Сухое гниющее дерево-труп с ветвистыми костяными рогами, висячими коконами тел и рваной вертикальной пастью.',
      () => {
        const g = new THREE.Group();

        // Infected mound + rotting roots
        scl(mesh(ball(1.95), M.soil, 0, 0.12, 0, g), 1.15, 0.28, 1.1);
        groundRoots(9, 2.55, 1.1, g, M.rot, M.soil, 8);

        const body = new THREE.Group();
        g.add(body);

        // Tall leaning twisted husk-trunk
        chain([
          [0, 0.1, -0.1],
          [-0.18, 1.45, -0.04],
          [0.12, 2.75, 0.1],
          [0.0, 3.65, 0.22]
        ], 0.92, 0.48, M.rot, body, 6);
        // Dark split bark/flesh shell flanking the vertical chest maw
        seg([-0.52, 0.9, 0.2], [-0.46, 2.95, 0.35], 0.34, 0.24, M.dark, body, 5);
        seg([0.52, 0.9, 0.2], [0.48, 2.95, 0.35], 0.34, 0.24, M.dark, body, 5);

        // Deep ripped vertical chest maw with horizontal needle teeth
        mesh(box(0.56, 1.95, 0.44), M.dark, 0, 1.95, 0.56, body);
        for (let i = -4; i <= 4; i++) {
          const y = 1.95 + i * 0.2;
          rot(mesh(cone(0.068, 0.36, 4), M.bone, -0.26, y, 0.78, body), 0, 0, -Math.PI / 2 - 0.15);
          rot(mesh(cone(0.068, 0.34, 4), M.bone, 0.26, y + 0.04, 0.78, body), 0, 0, Math.PI / 2 + 0.15);
        }

        // Pulsing infected bile sacs bursting out
        const sacs = [
          mesh(ball(0.46), M.rot, -0.82, 1.65, 0.24, body),
          mesh(ball(0.38), M.rot, 0.85, 2.3, 0.18, body),
          mesh(ball(0.34), M.meat, -0.62, 2.72, 0.36, body),
          mesh(ball(0.32), M.rot, 0.68, 1.15, 0.42, body)
        ];

        // Melted skull-face crown at top + massive dead-stag antlers with dangling cocoons
        const head = new THREE.Group();
        head.position.set(0, 3.62, 0.26);
        body.add(head);
        scl(mesh(ball(0.52), M.skin, 0, 0, 0, head), 0.88, 1.12, 0.96);
        scl(mesh(ball(0.28), M.rot, 0.28, -0.1, 0.2, head), 0.9, 1.1, 0.9);
        const e1 = hollowEye(0.16, -0.18, 0.1, 0.44, head, M.bone, M.dark, 0.26);
        const e2 = hollowEye(0.1, 0.22, 0.18, 0.44, head, M.bone, M.meat, 0.38);

        for (const s of [-1, 1]) {
          // Massive branching bone antlers
          chain([
            [s * 0.28, 0.28, -0.05],
            [s * 1.15, 0.88, -0.15],
            [s * 1.85, 1.78, 0.12],
            [s * 1.72, 2.45, 0.28]
          ], 0.14, 0.02, M.bone, head, 4, true);
          chain([
            [s * 1.1, 0.86, -0.12],
            [s * 1.28, 1.85, -0.35]
          ], 0.09, 0.015, M.bone, head, 4, true);
          // Dangling harvested human-cocoon bodies hanging from the antlers!
          hangingMeat([s * 1.48, 1.28, 0.0], 0.88 + (s > 0 ? 0.18 : 0), 0.24, head, M.skin);
        }

        // Orbiting sickly spores
        const spores = new THREE.Group();
        spores.position.set(0, 2.4, 0);
        g.add(spores);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          mesh(ball(0.085 + (i % 2) * 0.04), i % 3 === 0 ? M.bone : M.rot, Math.cos(a) * 1.85, Math.sin(a * 3) * 0.65, Math.sin(a) * 1.85, spores);
        }

        const eyes = [e1, e2];
        return {
          group: g,
          meta: { tris: countTris(g) },
          update(t, target) {
            sacs.forEach((s, i) => {
              const k = 1 + Math.sin(t * 2.5 + i * 1.2) * 0.14;
              s.scale.set(k, k, k);
            });
            body.rotation.z = Math.sin(t * 0.85) * 0.025;
            head.rotation.y = Math.sin(t * 0.6) * 0.16;
            spores.rotation.y = t * 0.75;
            lookAtTarget(eyes, target);
          }
        };
      }
    );

    register(
      'jawAltar',
      'god',
      'Пасть Земли',
      'Врытая в почву яма-чрево с аркой из гигантских рёбер, тремя рядами зубов и извивающимся языком с глазами.',
      () => {
        const g = new THREE.Group();

        // Wide raised soil crater rim + dark abyss inside
        rot(mesh(torus(2.25, 0.56, 5, 12), M.soil, 0, 0.24, 0, g), Math.PI / 2, 0, 0);
        mesh(cyl(1.9, 1.9, 0.16, 12), M.dark, 0, 0.08, 0, g);
        rot(mesh(torus(1.82, 0.28, 5, 12), M.meat, 0, 0.42, 0, g), Math.PI / 2, 0, 0);
        groundRoots(10, 3.25, 0.55, g, M.meat, M.soil, 9);

        // Towering curved rib-cage arch framing the pit like a colossal carcass
        for (const s of [-1, 1]) {
          for (let j = -1; j <= 1; j++) {
            const z = j * 0.92;
            const h = j === 0 ? 3.1 : 2.55;
            chain([
              [s * 2.1, 0.25, z],
              [s * 2.45, h * 0.55, z * 0.92],
              [s * 1.32, h, z * 0.8],
              [s * 0.55, h * 0.92, z * 0.72]
            ], 0.16, 0.04, M.bone, g, 4, true);
          }
        }

        // Triple jagged concentric tooth rings pointing ominously inward
        const teeth = [];
        for (const [cnt, rad, y, h, r, tilt] of [
          [14, 1.82, 0.78, 1.05, 0.2, 0.42],
          [10, 1.28, 0.5, 0.72, 0.15, 0.58],
          [7, 0.86, 0.28, 0.45, 0.11, 0.72]
        ]) {
          for (let i = 0; i < cnt; i++) {
            const a = (i / cnt) * Math.PI * 2 + rad;
            const o = mesh(cone(r, h, 4), M.bone, Math.cos(a) * rad, y, Math.sin(a) * rad, g);
            o.rotation.set(Math.sin(a) * -tilt, a, Math.cos(a) * tilt);
            teeth.push({ o, base: y, ph: i * 0.6 + rad });
          }
        }

        // Thrashing fleshy tongue-stalk rising from center with cluster of staring eyes
        const stalk = new THREE.Group();
        stalk.position.set(0, 0.1, 0);
        g.add(stalk);
        chain([[0, 0, 0], [0.18, 0.95, -0.1], [-0.14, 1.95, 0.12], [0, 2.55, 0.08]], 0.48, 0.3, M.meat, stalk, 6);
        scl(mesh(ball(0.46), M.skin, 0, 2.65, 0.08, stalk), 1.0, 1.15, 0.95);
        const topEye = hollowEye(0.28, 0, 2.75, 0.38, stalk, M.bone, M.dark, 0.28);
        const sideL = hollowEye(0.14, -0.34, 2.55, 0.25, stalk, M.bone, M.meat, 0.35);
        const sideR = hollowEye(0.14, 0.34, 2.55, 0.25, stalk, M.bone, M.meat, 0.35);

        const eyes = [topEye, sideL, sideR];
        return {
          group: g,
          meta: { tris: countTris(g) },
          update(t, target) {
            stalk.position.y = 0.1 + Math.sin(t * 2.1) * 0.2;
            stalk.rotation.z = Math.sin(t * 1.4) * 0.14;
            stalk.rotation.x = Math.cos(t * 1.1) * 0.1;
            for (const item of teeth) {
              item.o.position.y = item.base + Math.sin(t * 3.2 + item.ph) * 0.06;
            }
            lookAtTarget(eyes, target);
          }
        };
      }
    );

    register(
      'twinIdol',
      'god',
      'Двуликий Столп',
      'Тотем из двух сросшихся спинами трупов на чёрном столбе: улыбающийся и рыдающий, четыре длинные молящие руки и терновый нимб.',
      () => {
        const g = new THREE.Group();

        // Rough dark stone mound & meat ropes
        scl(mesh(ball(1.55), M.soil, 0, 0.15, 0, g), 1.1, 0.35, 0.95);
        groundRoots(8, 2.1, 0.72, g, M.dark, M.meat, 6);

        // Tall jagged central stake monolith
        mesh(box(1.12, 3.65, 0.88), M.dark, 0, 1.9, 0, g);
        // Bone cross-braces & meat bindings
        for (const y of [0.95, 2.05, 3.25]) {
          mesh(box(1.3, 0.14, 1.04), M.bone, 0, y, 0, g);
          seg([-0.68, y + 0.12, 0.54], [0.68, y - 0.12, 0.54], 0.04, 0.04, M.meat, g, 4);
        }

        // Front fused corpse — ecstatic wide-jawed grinning husk
        const fHead = new THREE.Group();
        fHead.position.set(0, 2.68, 0.58);
        g.add(fHead);
        scl(mesh(ball(0.56), M.skin, 0, 0, 0, fHead), 0.86, 1.25, 0.78);
        // Exposed front ribcage fused onto pillar
        ribCage(2.05, 0.72, 0.42, 0.58, 4, g, M.bone);
        scl(mesh(ball(0.32), M.meat, 0, 1.65, 0.36, g), 0.95, 1.25, 0.55);
        // Terrifying grinning maw
        mesh(box(0.68, 0.28, 0.2), M.dark, 0, -0.28, 0.34, fHead);
        toothRow(7, 0.58, -0.17, 0.43, true, 0.11, 0.025, fHead, M.bone, 1);
        toothRow(6, 0.52, -0.4, 0.42, false, 0.1, 0.024, fHead, M.bone, 5);
        const fEL = hollowEye(0.14, -0.19, 0.18, 0.36, fHead, M.bone, M.dark, 0.26);
        const fER = hollowEye(0.14, 0.19, 0.18, 0.36, fHead, M.bone, M.dark, 0.26);

        // Back fused corpse — weeping flayed husk dripping bone tears
        const bHead = new THREE.Group();
        bHead.position.set(0, 2.68, -0.58);
        bHead.rotation.y = Math.PI;
        g.add(bHead);
        scl(mesh(ball(0.56), M.meat, 0, 0, 0, bHead), 0.86, 1.25, 0.78);
        hollowEye(0.14, -0.19, 0.18, 0.34, bHead, M.dark, M.bone, 0.22);
        hollowEye(0.14, 0.19, 0.18, 0.34, bHead, M.dark, M.bone, 0.22);
        seg([-0.19, 0.04, 0.42], [-0.22, -0.55, 0.4], 0.045, 0.015, M.bone, bHead, 4);
        seg([0.19, 0.04, 0.42], [0.22, -0.58, 0.4], 0.045, 0.015, M.bone, bHead, 4);
        mesh(box(0.36, 0.44, 0.2), M.dark, 0, -0.32, 0.34, bHead);

        // Four long praying/grasping skeletal arms with splayed claws
        const arms = [];
        for (const s of [-1, 1]) {
          for (const [h, reach, lift] of [[1.82, 1.25, 0.35], [2.72, 1.35, 0.95]]) {
            const arm = new THREE.Group();
            arm.position.set(s * 0.56, h, 0.06);
            g.add(arm);
            chain([
              [0, 0, 0],
              [s * reach * 0.65, -0.05, 0.24],
              [s * reach, lift, 0.58]
            ], 0.075, 0.036, M.bone, arm, 4);
            clawHand([s * reach, lift, 0.58], [-s * 0.25, 0.6, 0.75], 1.6, M.skin, arm, 4);
            arms.push({ arm, s, h });
          }
        }

        // Twisted spiked bone halo skewering a pulsing meat heart
        const halo = new THREE.Group();
        halo.position.set(0, 4.35, 0);
        g.add(halo);
        mesh(torus(0.72, 0.08, 4, 12), M.bone, 0, 0, 0, halo);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          rot(mesh(cone(0.065, 0.42, 4), M.bone, Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0, halo), 0, 0, a - Math.PI / 2);
        }
        const heart = scl(mesh(ball(0.28), M.meat, 0, 0, 0, halo), 0.88, 1.25, 0.88);
        seg([0, -0.75, 0], [0, 0.75, 0], 0.035, 0.035, M.bone, halo, 4);

        const eyes = [fEL, fER];
        return {
          group: g,
          meta: { tris: countTris(g) },
          update(t, target) {
            halo.rotation.y = t * 0.7;
            halo.position.y = 4.35 + Math.sin(t * 2.0) * 0.1;
            const hb = 1 + Math.pow(Math.sin(t * 2.8) * 0.5 + 0.5, 3) * 0.22;
            heart.scale.set(0.88 * hb, 1.25 * hb, 0.88 * hb);
            for (const item of arms) {
              item.arm.rotation.z = Math.sin(t * 1.8 + item.h * 2 + item.s) * 0.11;
            }
            lookAtTarget(eyes, target);
          }
        };
      }
    );

    return {
      catalog,
      create(id) {
        const entry = catalog.find((c) => c.id === id);
        if (!entry) throw new Error('Unknown model: ' + id);
        const inst = entry.build();
        inst.entry = entry;
        return inst;
      }
    };
  }

  global.HPModels = { createLibrary };
})(window);

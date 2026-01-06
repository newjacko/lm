// v7.4 (refactor) — same behavior, cleaned up + safer guards
// Original source: jimboy3100/jimboy3100.github.io ogario/autoplay.js (raw link you provided)

(function () {
  "use strict";

  // ----------------------------
  // Globals (kept for compatibility)
  // ----------------------------
  window.autoteammatenicks = window.autoteammatenicks || [];
  window.targetFood = window.targetFood || null;
  window.autoPlay = window.autoPlay || false;

  window.doSplitFlag = window.doSplitFlag !== undefined ? window.doSplitFlag : true;
  window.VirusFlag = window.VirusFlag !== undefined ? window.VirusFlag : true;
  window.BiggerCellFlag = window.BiggerCellFlag !== undefined ? window.BiggerCellFlag : true;
  window.SmallerCellFlag = window.SmallerCellFlag !== undefined ? window.SmallerCellFlag : true;

  window.bestDist = window.bestDist || 10000;

  // ----------------------------
  // Tunables (numbers kept same)
  // ----------------------------
  const AVOID_VIRUS_COOLDOWN_MS = 1000;
  const BIG_CELL_HUD_COOLDOWN_MS = 1000;
  const SMALL_CELL_HUD_COOLDOWN_MS = 1000;
  const SPLIT_COOLDOWN_MS = 2000;
  const CORNER_SPLIT_COOLDOWN_MS = 8000;

  const FEED_RANGE = 760;
  const DANGER_RANGE = 760;
  const DANGER_CLOSE_RANGE = 95;
  const UPPER_HAND_RANGE = 320;

  const CORNER_RANGE = 760;
  const CORNER_DEEP_RANGE = 520;

  // “virus shoot detection”
  const VIRUS_X_ABS_MAX = 700;
  const VIRUS_X_ABS_MIN = 20;
  const BAD_X_ABS_MAX = 760;

  // ----------------------------
  // Small helpers
  // ----------------------------
  function hasLegendmod() {
    return !!(window.legendmod && window.legendmod5);
  }

  function hud(text, color) {
    // Keep original behavior (jQuery), but don’t hard-crash if $ is missing
    try {
      if (window.$ && $("#pause-hud").length) {
        if (color) {
          $("#pause-hud").html(`<font color='${color}'>${text}</font>`);
        } else {
          $("#pause-hud").html(String(text));
        }
      }
    } catch (_) {}
  }

  function cooldownFlag(flagName, ms) {
    window[flagName] = false;
    setTimeout(() => (window[flagName] = true), ms);
  }

  function calcDist(x, y) {
    // same math as original
    return Math.round(
      Math.sqrt(
        Math.pow(window.legendmod.playerX - x, 2) +
          Math.pow(window.legendmod.playerY - y, 2)
      )
    );
  }

  // Original file had a broken signature: function calcDistVirus(x, y, vx, vx)
  // Keep a “safe” version. (Not used by the main logic, but kept for parity.)
  function calcDistVirus(x, y, vx, vy) {
    return Math.round(
      Math.sqrt(Math.pow(vx - x, 2) + Math.pow(vy - y, 2))
    );
  }

  function GeneralAvoiding(target2, playerCell) {
    // same logic: flee opposite direction of the threat relative to player
    if (window.DistanceX[playerCell.id] > 0) target2.x = legendmod.mapMinX;
    else target2.x = legendmod.mapMaxX;

    if (window.DistanceY[playerCell.id] > 0) target2.y = legendmod.mapMinY;
    else target2.y = legendmod.mapMaxY;

    return target2;
  }

  function AnnounceDangerCellOpposite(a, b) {
    hud(`Danger:  ${a} and ${b} are diametral`);
  }

  function AnnounceBadCellShooting(vx, vy, name, x, y) {
    hud(
      `Shooting:  ${name}(${parseInt(x, 10)} , ${parseInt(y, 10)})from virus ${parseInt(
        vx,
        10
      )},${parseInt(vy, 10)}`
    );
  }

  function DefineSandwichCellCase() {
    if (window.FlagDangerCells.length <= 1) return;

    for (let i = 1; i < window.FlagDangerCells.length; i++) {
      const prevId = window.FlagDangerCells[i - 1];
      const curId = window.FlagDangerCells[i];

      const prevX = window.DangerDistanceX[prevId];
      const prevY = window.DangerDistanceY[prevId];
      const curX = window.DangerDistanceX[curId];
      const curY = window.DangerDistanceY[curId];

      // x<0 left y<0 up
      if (prevX > 0) {
        if (prevY > 0) {
          if (curX < 0 && curY < 0) {
            AnnounceDangerCellOpposite(
              window.DangerDistanceName[prevId],
              window.DangerDistanceName[curId]
            );
            window.SandwichCellCase = 0;
          }
        } else if (prevY < 0) {
          if (curX < 0 && curY > 0) {
            AnnounceDangerCellOpposite(
              window.DangerDistanceName[prevId],
              window.DangerDistanceName[curId]
            );
            window.SandwichCellCase = 1;
          }
        }
      } else if (prevX < 0) {
        if (prevY > 0) {
          if (curX > 0 && curY < 0) {
            AnnounceDangerCellOpposite(
              window.DangerDistanceName[prevId],
              window.DangerDistanceName[curId]
            );
            window.SandwichCellCase = 2;
          }
        } else if (prevY < 0) {
          if (curX > 0 && curY > 0) {
            AnnounceDangerCellOpposite(
              window.DangerDistanceName[prevId],
              window.DangerDistanceName[curId]
            );
            window.SandwichCellCase = 3;
          }
        }
      }
    }
  }

  function handleSandwichCellCase(target2) {
    let closestX = 1000;
    let closestY = 1000;
    let negativeX = false;
    let negativeY = false;

    Object.keys(window.FlagDangerCells).forEach((key) => {
      const id = window.FlagDangerCells[key];
      const dx = window.DangerDistanceX[id];
      const dy = window.DangerDistanceY[id];

      if (Math.abs(dx) < closestX) {
        closestX = Math.abs(dx);
        negativeX = dx < 0;
      }
      if (Math.abs(dy) < closestY) {
        closestY = Math.abs(dy);
        negativeY = dy < 0;
      }
    });

    if (negativeX) closestX = -closestX;
    if (negativeY) closestY = -closestY;

    // difference vs GeneralAvoiding (kept same)
    if (Math.abs(-closestX) < Math.abs(-closestY)) {
      target2.x = -closestX;
      target2.y = closestY;
    } else {
      target2.x = closestX;
      target2.y = -closestY;
    }

    return target2;
  }

  function avoidCorners(biggercell, target2, playerCell, doSplittoAvoidCorner) {
    const nearWallSelf =
      biggercell.x < legendmod.mapMinX + CORNER_RANGE ||
      biggercell.y < legendmod.mapMinY + CORNER_RANGE ||
      biggercell.x > legendmod.mapMaxX - CORNER_RANGE ||
      biggercell.y > legendmod.mapMaxY - CORNER_RANGE;

    const nearWallEnemy =
      playerCell.x < legendmod.mapMinX + CORNER_RANGE ||
      playerCell.y < legendmod.mapMinY + CORNER_RANGE ||
      playerCell.x > legendmod.mapMaxX - CORNER_RANGE ||
      playerCell.y > legendmod.mapMaxY - CORNER_RANGE;

    if (!nearWallSelf || !nearWallEnemy) return (target2, doSplittoAvoidCorner);

    let defineCornercaseX, defineCornercaseY;
    let distanceCornerX, distanceCornerY;

    if (playerCell.x < legendmod.mapMinX + CORNER_RANGE) {
      target2.y = biggercell.y < playerCell.y ? legendmod.mapMinY : legendmod.mapMaxY;
      defineCornercaseX = "left";
      distanceCornerX = playerCell.x - legendmod.mapMinX;
      hud(`Avoiding corners X- ${playerCell.x}`);
    }

    if (playerCell.y < legendmod.mapMinY + CORNER_RANGE) {
      target2.x = biggercell.x < playerCell.x ? legendmod.mapMinX : legendmod.mapMaxX;
      defineCornercaseY = "up";
      distanceCornerY = playerCell.y - legendmod.mapMinY;
      hud(`Avoiding corners Y- ${playerCell.y}`);
    }

    if (playerCell.x > legendmod.mapMaxX - CORNER_RANGE) {
      target2.y = biggercell.y < playerCell.y ? legendmod.mapMinY : legendmod.mapMaxY;
      defineCornercaseX = "right";
      distanceCornerX = playerCell.x - legendmod.mapMinX;
      hud(`Avoiding corners X+ ${playerCell.x}`);
    }

    if (playerCell.y > legendmod.mapMaxY - CORNER_RANGE) {
      target2.x = biggercell.x < playerCell.x ? legendmod.mapMinX : legendmod.mapMaxX;
      defineCornercaseY = "down";
      distanceCornerY = playerCell.y - legendmod.mapMinY;
      hud(`Avoiding corners Y+ ${playerCell.x}`);
    }

    const veryNearWall =
      playerCell.x < legendmod.mapMinX + CORNER_DEEP_RANGE ||
      playerCell.y < legendmod.mapMinY + CORNER_DEEP_RANGE ||
      playerCell.x > legendmod.mapMaxX - CORNER_DEEP_RANGE ||
      playerCell.y > legendmod.mapMaxY - CORNER_DEEP_RANGE;

    // Keep original corner escape choices
    if (veryNearWall) {
      if (defineCornercaseX === "left" && defineCornercaseY === "up") {
        if (Math.abs(distanceCornerX) < Math.abs(distanceCornerY)) target2.x = legendmod.mapMaxX;
        else target2.y = legendmod.mapMaxY;
      } else if (defineCornercaseX === "left" && defineCornercaseY === "down") {
        if (Math.abs(distanceCornerX) < Math.abs(distanceCornerY)) target2.x = legendmod.mapMaxX;
        else target2.y = legendmod.mapMinY;
      } else if (defineCornercaseX === "right" && defineCornercaseY === "up") {
        if (Math.abs(distanceCornerX) < Math.abs(distanceCornerY)) target2.x = legendmod.mapMaxX;
        else target2.y = legendmod.mapMaxY;
      } else if (defineCornercaseX === "right" && defineCornercaseY === "down") {
        if (Math.abs(distanceCornerX) < Math.abs(distanceCornerY)) target2.x = legendmod.mapMinX;
        else target2.y = legendmod.mapMinY;
      }
    }

    doSplittoAvoidCorner = true;
    return (target2, doSplittoAvoidCorner);
  }

  function DefineVirusshootCaseAndShoot(target2, doFeed, VirusCellDontDoTheRest) {
    if (!(window.FlagVirusCells.length > 0 && window.BadCellsDistanceName.length > 0)) return;

    for (let i = 0; i < window.FlagVirusCells.length; i++) {
      const virusId = window.FlagVirusCells[i];

      for (let j = 0; j < window.FlagDangerCells.length; j++) {
        const dangerId = window.FlagDangerCells[j];

        const virusDx = window.VirusDistanceX[virusId];
        const virusDy = window.VirusDistanceY[virusId];

        const badDx = window.BadCellsDistanceX[dangerId];
        const badDy = window.BadCellsDistanceY[dangerId];
        const badName = window.BadCellsDistanceName[dangerId];

        if (
          Math.abs(virusDx) < VIRUS_X_ABS_MAX &&
          Math.abs(virusDx) > VIRUS_X_ABS_MIN &&
          Math.abs(badDx) < BAD_X_ABS_MAX
        ) {
          if (application.lastSentClanTag !== "" || !window.teammatenicks.includes(badName)) {
            if (Math.abs(virusDx) < Math.abs(badDx) && Math.abs(virusDy) < Math.abs(badDy)) {
              // quadrant matching (same as original)
              const sameQuadrant =
                (virusDx > 0 && badDx > 0 && virusDy > 0 && badDy > 0) ||
                (virusDx > 0 && badDx < 0 && virusDy > 0 && badDy < 0) ||
                (virusDx < 0 && badDx > 0 && virusDy < 0 && badDy > 0) ||
                (virusDx < 0 && badDx < 0 && virusDy < 0 && badDy < 0);

              if (sameQuadrant) {
                AnnounceBadCellShooting(virusDx, virusDy, badName, badDx, badDy);
                target2.x = virusDx;
                target2.y = virusDy;
                doFeed = true;
                VirusCellDontDoTheRest = true;
                return (target2, doFeed, VirusCellDontDoTheRest);
              }
            }
          }
        }
      }
    }
  }

  // ----------------------------
  // Main tick function (kept name: calcTarget)
  // ----------------------------
  function calcTarget() {
    if (!hasLegendmod()) return;
    if (!window.legendmod.playerCells || window.legendmod.playerCells.length === 0) return;

    // Keep original “force settings”
    window.legendmod5.virMassShots = true;
    window.legendmod5.noNames = false;
    window.legendmod5.autoHideNames = false;
    window.legendmod5.autoHideMass = false;
    window.legendmod5.hideMyName = false;
    window.legendmod5.hideTeammatesNames = false;
    window.legendmod5.showMass = true;
    window.legendmod5.hideEnemiesMass = false;
    window.legendmod5.autoHideFood = false;
    window.legendmod5.autoHideFoodOnZoom = false;

    let target; // food target (closest)
    const target2 = {}; // “action” target (movement / feed / etc)

    let bestDist = 10000;
    let bestDist2 = 10000;

    let PlayerCell;
    let doSplit = false;
    let doSplittoAvoidCorner = false;
    let doFeed = false;

    // Reset arrays each tick (same as original)
    window.DistanceX = [];
    window.DistanceY = [];
    window.DistanceName = []; // names of all cells
    window.DistanceId = [];

    window.DangerDistanceX = [];
    window.DangerDistanceY = [];
    window.DangerDistanceName = []; // names of all dangerous cells

    window.VirusDistanceX = [];
    window.VirusDistanceY = [];

    let VirusCellDontDoTheRest = false;

    window.FlagDangerCells = [];
    window.FlagVirusCells = [];

    window.BadCellsDistanceX = [];
    window.BadCellsDistanceY = [];
    window.BadCellsDistanceName = []; // top 5 leaderboard names

    window.SandwichCellCase = null;

    // Find biggest + smallest player cell (same logic)
    let biggercell = { mass: 0 };
    let smallercell = { mass: 25000 };

    for (let i = 0; i < window.legendmod.playerCells.length; i++) {
      const pc = window.legendmod.playerCells[i];
      if (pc.mass > biggercell.mass) biggercell = pc;
      if (pc.mass < smallercell.mass) smallercell = pc;
    }

    // Find nearest food (same logic)
    Object.keys(window.legendmod.food || {}).forEach((node) => {
      const cell = window.legendmod.food[node];
      if (!cell || !cell.isFood) return;

      const distance = calcDist(cell.x, cell.y);
      if (distance < bestDist) {
        target = cell;
        bestDist = distance;
      }
    });

    let distcounterflag = 0;

    // Scan cells and decide behavior (same structure)
    Object.keys(window.legendmod.cells || {}).forEach((node) => {
      distcounterflag++;
      PlayerCell = window.legendmod.cells[node];
      if (!PlayerCell) return;

      const distancePlayerCell = calcDist(PlayerCell.x, PlayerCell.y);
      if (PlayerCell.nick === window.legendmod.playerNick) return;

      try {
        window.DistanceX[PlayerCell.id] = PlayerCell.x - window.legendmod.playerX;
        window.DistanceY[PlayerCell.id] = PlayerCell.y - window.legendmod.playerY;
        window.DistanceName[PlayerCell.id] = PlayerCell.nick;
        window.DistanceId[distcounterflag] = PlayerCell.id;

        if (PlayerCell.isVirus) window.FlagVirusCells.push(PlayerCell.id);

        for (let i = 0; i < window.FlagVirusCells.length; i++) {
          const id = window.FlagVirusCells[i];
          window.VirusDistanceX[id] = window.DistanceX[id];
          window.VirusDistanceY[id] = window.DistanceY[id];
        }
      } catch (_) {
        // ignore
      } finally {
        // 1) Avoid viruses
        if (
          distancePlayerCell < window.legendmod.playerSize + PlayerCell.size &&
          biggercell.mass > 125 + 1.25 * ((7 - PlayerCell.mass) * 12) &&
          PlayerCell.isVirus &&
          window.legendmod.playerCells.length !== 16
        ) {
          if (window.VirusFlag === true) {
            cooldownFlag("VirusFlag", AVOID_VIRUS_COOLDOWN_MS);
            hud(
              `${PlayerCell.nick || "Virus"} is close.\nX: ${parseInt(
                window.DistanceX[PlayerCell.id],
                10
              )} , Y: ${parseInt(window.DistanceY[PlayerCell.id], 10)}`,
              PlayerCell.color
            );
          }

          target2.x =
            window.DistanceX[PlayerCell.id] > 0 ? legendmod.mapMinX : legendmod.mapMaxX;
          target2.y =
            window.DistanceY[PlayerCell.id] > 0 ? legendmod.mapMinY : legendmod.mapMaxY;
        }

        // 2) Feed teammates on tag
        else if (
          distancePlayerCell < PlayerCell.size + window.legendmod.playerSize + FEED_RANGE &&
          window.teammatenicks &&
          window.teammatenicks.includes(PlayerCell.nick) &&
          application.lastSentClanTag !== ""
        ) {
          console.log("feed!");
          window.autoteammatenicks[PlayerCell.name] = true;

          target2.x = PlayerCell.x;
          target2.y = PlayerCell.y;

          if (
            PlayerCell.mass !== 0 &&
            PlayerCell.mass !== "0" &&
            PlayerCell.name !== "" &&
            PlayerCell.nick != null
          ) {
            doFeed = true;
          }

          hud(
            `${PlayerCell.nick} (mass: ${PlayerCell.mass}) is teammate.\nX: ${parseInt(
              window.DistanceX[PlayerCell.id],
              10
            )} , Y: ${parseInt(window.DistanceY[PlayerCell.id], 10)}`,
            PlayerCell.color
          );
        }

        // 3) Avoid danger cells
        else if (
          (distancePlayerCell < PlayerCell.size + window.legendmod.playerSize + DANGER_RANGE &&
            PlayerCell.mass > biggercell.mass * 2.5) ||
          (distancePlayerCell < PlayerCell.size + window.legendmod.playerSize + DANGER_CLOSE_RANGE &&
            PlayerCell.mass > biggercell.mass * 1.25)
        ) {
          window.DangerDistanceX[PlayerCell.id] = window.DistanceX[PlayerCell.id];
          window.DangerDistanceY[PlayerCell.id] = window.DistanceY[PlayerCell.id];
          window.DangerDistanceName[PlayerCell.id] = window.DistanceName[PlayerCell.id];
          window.FlagDangerCells.push(PlayerCell.id);

          DefineSandwichCellCase();

          if (distancePlayerCell - PlayerCell.size < bestDist2) {
            bestDist2 = distancePlayerCell - PlayerCell.size;
          }

          // If top 5 behind virus (same checks, but guarded against short leaderboard)
          const lb = legendmod.leaderboard || [];
          const top5 = lb.slice(0, 5).map((x) => x && x.nick).filter(Boolean);

          if (
            top5.length > 0 &&
            top5.some((name) => window.DangerDistanceName.includes(name)) &&
            window.legendmod.playerSize > 140
          ) {
            for (let i = 0; i < 5; i++) {
              for (let j = 0; j < lb.length; j++) {
                const dangerId = window.FlagDangerCells[i];
                if (!dangerId || !lb[j]) continue;

                if (window.DangerDistanceName[dangerId] === lb[j].nick) {
                  window.BadCellsDistanceX[dangerId] = window.DangerDistanceX[dangerId];
                  window.BadCellsDistanceY[dangerId] = window.DangerDistanceY[dangerId];
                  window.BadCellsDistanceName[dangerId] = window.DangerDistanceName[dangerId];
                }
              }
            }
            DefineVirusshootCaseAndShoot(target2, doFeed);
          }

          if (distancePlayerCell - PlayerCell.size <= bestDist2 && !VirusCellDontDoTheRest) {
            if (window.BiggerCellFlag === true) {
              cooldownFlag("BiggerCellFlag", BIG_CELL_HUD_COOLDOWN_MS);
              hud(
                `${PlayerCell.nick} (mass: ${PlayerCell.mass}) is close.\nX: ${parseInt(
                  window.DistanceX[PlayerCell.id],
                  10
                )} , Y: ${parseInt(window.DistanceY[PlayerCell.id], 10)}`,
                PlayerCell.color
              );
            }

            if (window.SandwichCellCase != null) {
              handleSandwichCellCase(target2);
              window.SandwichCellCase = null;

              avoidCorners(biggercell, target2, PlayerCell, doSplittoAvoidCorner);
            } else {
              GeneralAvoiding(target2, PlayerCell);
              avoidCorners(biggercell, target2, PlayerCell, doSplittoAvoidCorner);
            }
          }
        }

        // 4) Upper hand behavior (follow/split)
        else if (
          distancePlayerCell < PlayerCell.size + window.legendmod.playerSize + UPPER_HAND_RANGE &&
          PlayerCell.mass * 1.4 < biggercell.mass &&
          biggercell.mass > 130 &&
          !VirusCellDontDoTheRest
        ) {
          // split only when you have 1 cell (same)
          if (
            PlayerCell.mass !== 0 &&
            PlayerCell.nick !== "" &&
            PlayerCell.mass * 3 < biggercell.mass &&
            window.legendmod.playerCells.length === 1 &&
            !(PlayerCell.mass * 10 < biggercell.mass && biggercell.mass > 260)
          ) {
            if (window.SmallerCellFlag === true) {
              cooldownFlag("SmallerCellFlag", SMALL_CELL_HUD_COOLDOWN_MS);
              hud(
                `${PlayerCell.nick} (mass: ${PlayerCell.mass}) is close and will be eaten by split.\nX: ${parseInt(
                  window.DistanceX[PlayerCell.id],
                  10
                )} , Y: ${parseInt(window.DistanceY[PlayerCell.id], 10)}`,
                PlayerCell.color
              );
            }

            target2.x = PlayerCell.x;
            target2.y = PlayerCell.y;

            if (PlayerCell.mass !== 0 && PlayerCell.mass !== "0") doSplit = true;
          }
          // follow cell (same)
          else if (PlayerCell.mass * 1.4 < biggercell.mass && !(PlayerCell.mass * 10 < biggercell.mass)) {
            if (window.SmallerCellFlag === true) {
              cooldownFlag("SmallerCellFlag", SMALL_CELL_HUD_COOLDOWN_MS);
              hud(
                `${PlayerCell.nick} (mass: ${PlayerCell.mass}) is close, AI follows...\nX: ${parseInt(
                  window.DistanceX[PlayerCell.id],
                  10
                )} , Y: ${parseInt(window.DistanceY[PlayerCell.id], 10)}`,
                PlayerCell.color
              );
            }
            target2.x = PlayerCell.x;
            target2.y = PlayerCell.y;
          }
        }
      }
    });

    // Move toward closest food (original does this even if target2 is set; keep same call)
    if (target !== undefined) {
      window.legendmod.sendPosition(target, target2);
    }

    // Actions (same order/flags)
    if (doSplit === true && window.doSplitFlag === true) {
      doSplit = false;
      window.doSplitFlag = false;
      setTimeout(() => (window.doSplitFlag = true), SPLIT_COOLDOWN_MS);
      window.legendmod.sendAction(17);
    } else if (doSplittoAvoidCorner === true && window.doSplitFlag === true) {
      doSplittoAvoidCorner = false;
      window.doSplitFlag = false;
      setTimeout(() => (window.doSplitFlag = true), CORNER_SPLIT_COOLDOWN_MS);
      window.legendmod.sendAction(17);
    } else if (doFeed) {
      doFeed = false;
      window.legendmod.sendAction(21);
    }
  }

  // ----------------------------
  // Export (keep original names)
  // ----------------------------
  window.calcTarget = calcTarget;

  // Keep helper names accessible (optional but useful for tweaking)
  window.GeneralAvoiding = GeneralAvoiding;
  window.DefineVirusshootCaseAndShoot = DefineVirusshootCaseAndShoot;
  window.DefineSandwichCellCase = DefineSandwichCellCase;
  window.handleSandwichCellCase = handleSandwichCellCase;
  window.avoidCorners = avoidCorners;
  window.calcDist = calcDist;
  window.calcDistVirus = calcDistVirus;
  window.AnnounceDangerCellOpposite = AnnounceDangerCellOpposite;
  window.AnnounceBadCellShooting = AnnounceBadCellShooting;
})();

function placeBsBtn() {
	var importBtn = "<button id='import' class='bs-btn bs-btn-default'>Import</button>";
	$("#import-1_wrapper #import").remove();
	$("#import-1_wrapper").append(importBtn);

	$("#import.bs-btn").click(function () {
		var pokes = document.getElementsByClassName("import-team-text")[0].value;
		var name = document.getElementsByClassName("import-name-text")[0].value.trim() === "" ? "Custom Set" : document.getElementsByClassName("import-name-text")[0].value;
		addSets(pokes, name);
	});
}

function ExportPokemon(pokeInfo) {
	var pokemon = createPokemon(pokeInfo);
	var fullSetName = pokeInfo.find("input.set-selector").val();
	var pokemonName = fullSetName.substring(0, fullSetName.indexOf(" ("));
	var setName = fullSetName.substring(fullSetName.indexOf("(") + 1, fullSetName.lastIndexOf(")"));
	var set = setdex[pokemonName] && setdex[pokemonName][setName];
	var exportName = set && set.nickname ? set.nickname + " (" + pokemon.name + ")" : pokemon.name;
	var genderTag = pokemon.gender === "M" || pokemon.gender === "F" ? " (" + pokemon.gender + ")" : "";
	var EV_counter = 0;
	var finalText = "";
	finalText = exportName + genderTag + (pokemon.item ? " @ " + pokemon.item : "") + "\n";
	finalText += "Level: " + pokemon.level + "\n";
	finalText += pokemon.nature && gen > 2 ? pokemon.nature + " Nature" + "\n" : "";
	if (gen === 9) {
		var teraType = pokeInfo.find(".teraType").val();
		if (teraType !== undefined && teraType !== pokemon.types[0]) {
			finalText += "Tera Type: " + teraType + "\n";
		}
	}
	finalText += pokemon.ability ? "Ability: " + pokemon.ability + "\n" : "";
	var EVs_ARRAY = [];
	var STAT_EXP_ARRAY = [];
	for (var stat in pokemon.evs) {
		if (gen === 1 && stat === 'spd') continue;
		var ev = pokemon.evs[stat] ? pokemon.evs[stat] : 0;
		if (gen < 3) {
			var legacyStat = statToLegacyStat(calc.Stats.displayStat(stat).toLowerCase(), gen);
			var statExp = ~~pokeInfo.find("." + legacyStat + " .g1g2-evs").val();
			var importedEV = set ? getSetEV(set, gen, legacyStat) : undefined;
			if (importedEV !== undefined && calc.Stats.EVToStatEXP(importedEV) === statExp) {
				ev = importedEV;
			}
			if (!(gen === 2 && stat === 'spd') &&
				statExp !== 0 && calc.Stats.EVToStatEXP(ev) !== statExp) {
				STAT_EXP_ARRAY.push(statExp + " " + calc.Stats.displayStat(stat));
			}
		}
		if (ev > 0) {
			EVs_ARRAY.push(ev + " " + calc.Stats.displayStat(stat));
		}
		EV_counter += ev;
		if (gen == 1) {
			if (EV_counter > 65535 * 5) break;
		} else if (gen == 2) {
			if (EV_counter > 65535 * 6) break;
		} else {
			if (EV_counter > 510) break;
		}
	}
	if (EVs_ARRAY.length > 0) {
		finalText += "EVs: ";
		finalText += serialize(EVs_ARRAY, " / ");
		finalText += "\n";
	}
	if (STAT_EXP_ARRAY.length > 0) {
		finalText += "Stat EXP: ";
		finalText += serialize(STAT_EXP_ARRAY, " / ");
		finalText += "\n";
	}

	var IVs_ARRAY = [];
	for (var stat in pokemon.ivs) {
		if (gen === 1 && stat === 'spd') continue;
		var iv = pokemon.ivs[stat] ? pokemon.ivs[stat] : 0;
		if (gen > 2) {
			IVs_ARRAY.push(iv + " " + calc.Stats.displayStat(stat));
		} else {
			var dv = calc.Stats.IVToDV(iv);
			IVs_ARRAY.push((dv * 2) + " " + calc.Stats.displayStat(stat));
		}
	}
	if (IVs_ARRAY.length > 0) {
		finalText += "IVs: ";
		finalText += serialize(IVs_ARRAY, " / ");
		finalText += "\n";
	}

	for (var i = 0; i < 4; i++) {
		var moveName = pokemon.moves[i].name;
		if (moveName !== "(No Move)") {
			finalText += "- " + moveName + "\n";
		}
	}
	finalText = finalText.trim();
	$("textarea.import-team-text").val(finalText);
}

$("#save-set").click(function () {
	ExportPokemon($("#p1"));
	var pokes = document.getElementsByClassName("import-team-text")[0].value;
	var name = document.getElementsByClassName("import-name-text")[0].value.trim() === "" ? "Custom Set" : document.getElementsByClassName("import-name-text")[0].value;
	addSets(pokes, name);
});

$("#exportL").click(function () {
	ExportPokemon($("#p1"));
});

$("#exportR").click(function () {
	ExportPokemon($("#p2"));
});

function serialize(array, separator) {
	var text = "";
	for (var i = 0; i < array.length; i++) {
		if (i < array.length - 1) {
			text += array[i] + separator;
		} else {
			text += array[i];
		}
	}
	return text;
}

function getAbility(row) {
	var ability = row[1] ? row[1].trim() : '';
	if (calc.ABILITIES[9].indexOf(ability) !== -1) return ability;
}

function getTeraType(row) {
	var teraType = row[1] ? row[1].trim() : '';
	if (Object.keys(calc.TYPE_CHART[9]).slice(1).indexOf(teraType) !== -1) return teraType;
}

function statToLegacyStat(stat, generation) {
	switch (stat) {
	case 'hp':
		return "hp";
	case 'atk':
		return "at";
	case 'def':
		return "df";
	case 'spa':
		return generation === 1 ? "sl" : "sa";
	case 'spc':
		return generation === 1 ? "sl" : "sa";
	case 'spd':
		return generation === 2 ? "sa" : "sd";
	case 'spe':
		return "sp";
	}
}

function getStats(currentPoke, rows, offset) {
	currentPoke.nature = "Serious";
	var currentEV;
	var currentIV;
	var currentAbility;
	var currentTeraType;
	var currentNature;
	currentPoke.level = 100;
	var defaultIVs = {};
	for (var i = 0; i < LEGACY_STATS[gen].length; i++) {
		defaultIVs[LEGACY_STATS[gen][i]] = gen < 3 ? 15 : 31;
	}
	if (gen < 3) {
		currentPoke.dvs = defaultIVs;
	} else {
		currentPoke.ivs = defaultIVs;
	}
	for (var x = offset; x < offset + 9; x++) {
		var currentRow = rows[x] ? rows[x].split(/[/:]/) : '';
		var evs = {};
		var ivs = {};
		var ev;
		var j;

		switch (currentRow[0]) {
		case 'Level':
			currentPoke.level = parseInt(currentRow[1].trim());
			break;
		case 'EVs':
			if (gen === 1) {
				evs = {hp: 0, at: 0, df: 0, sl: 0, sp: 0};
			} else if (gen === 2) {
				evs = {hp: 0, at: 0, df: 0, sa: 0, sd: 0, sp: 0};
			}
			for (j = 1; j < currentRow.length; j++) {
				currentEV = currentRow[j].trim().split(" ");
				currentEV[1] = statToLegacyStat(currentEV[1].toLowerCase(), gen);
				evs[currentEV[1]] = parseInt(currentEV[0]);
			}
			currentPoke.evs = evs;
			break;
		case 'Stat EXP':
			var statExp = currentPoke.statExp || {};
			for (j = 1; j < currentRow.length; j++) {
				currentEV = currentRow[j].trim().split(" ");
				currentEV[1] = statToLegacyStat(currentEV[1].toLowerCase(), gen);
				statExp[currentEV[1]] = parseInt(currentEV[0]);
			}
			currentPoke.statExp = statExp;
			break;
		case 'IVs':
			ivs = gen < 3 ? currentPoke.dvs : currentPoke.ivs;
			for (j = 1; j < currentRow.length; j++) {
				currentIV = currentRow[j].trim().split(" ");
				currentIV[1] = statToLegacyStat(currentIV[1].toLowerCase(), gen);
				if (gen < 3) {
					ivs[currentIV[1]] = Math.floor(parseInt(currentIV[0]) / 2);
				} else {
					ivs[currentIV[1]] = parseInt(currentIV[0]);
				}
			}
			if (gen < 3) currentPoke.dvs = ivs;
			else currentPoke.ivs = ivs;
			break;
		case 'DVs':
			for (j = 1; j < currentRow.length; j++) {
				currentIV = currentRow[j].trim().split(" ");
				currentIV[1] = statToLegacyStat(currentIV[1].toLowerCase(), gen);
				currentPoke.dvs = currentPoke.dvs || {};
				currentPoke.dvs[currentIV[1]] = parseInt(currentIV[0]);
			}
			break;

		}
		currentAbility = rows[x] ? rows[x].trim().split(":") : '';
		if (currentAbility[0] == "Ability") {
			currentPoke.ability = currentAbility[1].trim();
		}

		currentTeraType = rows[x] ? rows[x].trim().split(":") : '';
		if (currentTeraType[0] == "Tera Type") {
			currentPoke.teraType = currentTeraType[1].trim();
		}

		currentNature = rows[x] ? rows[x].trim().split(" ") : '';
		if (currentNature[1] == "Nature") {
			currentPoke.nature = currentNature[0];
		}
	}
	return currentPoke;
}

function getItem(currentRow, j) {
	for (;j < currentRow.length; j++) {
		var item = currentRow[j].trim();
		if (calc.ITEMS[9].indexOf(item) != -1) {
			return item;
		}
	}
}

function getMoves(currentPoke, rows, offset) {
	var movesFound = false;
	var moves = [];
	for (var x = offset; x < offset + 12; x++) {
		if (rows[x]) {
			if (rows[x][0] == "-") {
				movesFound = true;
				var move = rows[x].substr(2, rows[x].length - 2).replace("[", "").replace("]", "").replace("  ", "");
				moves.push(move);
			} else {
				if (movesFound == true) {
					break;
				}
			}
		}
	}
	currentPoke.moves = moves;
	return currentPoke;
}

function addToDex(poke) {
	var dexObject = {};
	if ($("#randoms").prop("checked")) {
		if (GEN9RANDOMBATTLE[poke.name] == undefined) GEN9RANDOMBATTLE[poke.name] = {};
		if (GEN8RANDOMBATTLE[poke.name] == undefined) GEN8RANDOMBATTLE[poke.name] = {};
		if (GEN7RANDOMBATTLE[poke.name] == undefined) GEN7RANDOMBATTLE[poke.name] = {};
		if (GEN6RANDOMBATTLE[poke.name] == undefined) GEN6RANDOMBATTLE[poke.name] = {};
		if (GEN5RANDOMBATTLE[poke.name] == undefined) GEN5RANDOMBATTLE[poke.name] = {};
		if (GEN4RANDOMBATTLE[poke.name] == undefined) GEN4RANDOMBATTLE[poke.name] = {};
		if (GEN3RANDOMBATTLE[poke.name] == undefined) GEN3RANDOMBATTLE[poke.name] = {};
		if (GEN2RANDOMBATTLE[poke.name] == undefined) GEN2RANDOMBATTLE[poke.name] = {};
		if (GEN1RANDOMBATTLE[poke.name] == undefined) GEN1RANDOMBATTLE[poke.name] = {};
	} else {
		if (SETDEX_SV[poke.name] == undefined) SETDEX_SV[poke.name] = {};
		if (SETDEX_SS[poke.name] == undefined) SETDEX_SS[poke.name] = {};
		if (SETDEX_SM[poke.name] == undefined) SETDEX_SM[poke.name] = {};
		if (SETDEX_XY[poke.name] == undefined) SETDEX_XY[poke.name] = {};
		if (SETDEX_BW[poke.name] == undefined) SETDEX_BW[poke.name] = {};
		if (SETDEX_DPP[poke.name] == undefined) SETDEX_DPP[poke.name] = {};
		if (SETDEX_ADV[poke.name] == undefined) SETDEX_ADV[poke.name] = {};
		if (SETDEX_GSC[poke.name] == undefined) SETDEX_GSC[poke.name] = {};
		if (SETDEX_RBY[poke.name] == undefined) SETDEX_RBY[poke.name] = {};
	}
	if (poke.ability !== undefined) {
		dexObject.ability = poke.ability;
	}
	if (poke.teraType !== undefined) {
		dexObject.teraType = poke.teraType;
	}
	dexObject.level = poke.level;
	dexObject.evs = poke.evs;
	dexObject.statExp = poke.statExp;
	dexObject.ivs = poke.ivs;
	dexObject.dvs = poke.dvs;
	dexObject.moves = poke.moves;
	dexObject.nature = poke.nature;
	dexObject.item = poke.item;
	dexObject.gender = poke.gender;
	dexObject.nickname = poke.nickname;
	dexObject.isCustomSet = poke.isCustomSet;
	var customsets;
var ensure = function (name) { if (typeof window[name] === 'undefined') window[name] = {}; };
[
  "CUSTOMSETDEX_RB","CUSTOMSETDEX_Y","CUSTOMSETDEX_GS","CUSTOMSETDEX_C","CUSTOMSETDEX_RS",
  "CUSTOMSETDEX_RSFR","CUSTOMSETDEX_RSIT","CUSTOMSETDEX_RSDE","CUSTOMSETDEX_RSES","CUSTOMSETDEX_RSJA",
  "CUSTOMSETDEX_E","CUSTOMSETDEX_EFR","CUSTOMSETDEX_EIT","CUSTOMSETDEX_EDE","CUSTOMSETDEX_EES","CUSTOMSETDEX_EJA",
  "CUSTOMSETDEX_FRLG","CUSTOMSETDEX_FRLGDE","CUSTOMSETDEX_FRLGES","CUSTOMSETDEX_FRLGJA",
  "CUSTOMSETDEX_DP","CUSTOMSETDEX_Pl","CUSTOMSETDEX_HGSS",
  "CUSTOMSETDEX_BW","CUSTOMSETDEX_B2W2","CUSTOMSETDEX_B2W2HC",
  "CUSTOMSETDEX_XY","CUSTOMSETDEX_ORAS",
  "CUSTOMSETDEX_SM","CUSTOMSETDEX_USUM","CUSTOMSETDEX_SS",
  "CUSTOMSETDEX_BDSP","CUSTOMSETDEX_SV"
].forEach(ensure);
	if (localStorage.customsets) {
		customsets = JSON.parse(localStorage.customsets);
	} else {
		customsets = {};
	}
	if (!customsets[poke.name]) {
		customsets[poke.name] = {};
	}
	customsets[poke.name][poke.nameProp] = dexObject;
	if (poke.name === "Aegislash-Blade") {
		if (!customsets["Aegislash-Shield"]) {
			customsets["Aegislash-Shield"] = {};
		}
		customsets["Aegislash-Shield"][poke.nameProp] = dexObject;
	}
	updateDex(customsets);
}

function updateDex(customsets) {
	for (var pokemon in customsets) {
		for (var moveset in customsets[pokemon]) {
			if (!SETDEX_SV[pokemon]) SETDEX_SV[pokemon] = {};
			SETDEX_SV[pokemon][moveset] = customsets[pokemon][moveset];
			if (!SETDEX_SS[pokemon]) SETDEX_SS[pokemon] = {};
			SETDEX_SS[pokemon][moveset] = customsets[pokemon][moveset];
			if (!SETDEX_SM[pokemon]) SETDEX_SM[pokemon] = {};
			SETDEX_SM[pokemon][moveset] = customsets[pokemon][moveset];
			if (!SETDEX_XY[pokemon]) SETDEX_XY[pokemon] = {};
			SETDEX_XY[pokemon][moveset] = customsets[pokemon][moveset];
			if (!SETDEX_BW[pokemon]) SETDEX_BW[pokemon] = {};
			SETDEX_BW[pokemon][moveset] = customsets[pokemon][moveset];
			if (!SETDEX_DPP[pokemon]) SETDEX_DPP[pokemon] = {};
			SETDEX_DPP[pokemon][moveset] = customsets[pokemon][moveset];
			if (!SETDEX_ADV[pokemon]) SETDEX_ADV[pokemon] = {};
			SETDEX_ADV[pokemon][moveset] = customsets[pokemon][moveset];
			if (!SETDEX_GSC[pokemon]) SETDEX_GSC[pokemon] = {};
			SETDEX_GSC[pokemon][moveset] = customsets[pokemon][moveset];
			if (!SETDEX_RBY[pokemon]) SETDEX_RBY[pokemon] = {};
			SETDEX_RBY[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_RB[pokemon]) CUSTOMSETDEX_RB[pokemon] = {};
			CUSTOMSETDEX_RB[pokemon][moveset] = customsets[pokemon][moveset];
			if(!CUSTOMSETDEX_Y[pokemon]) CUSTOMSETDEX_Y[pokemon] = {};
			CUSTOMSETDEX_Y[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_GS[pokemon]) CUSTOMSETDEX_GS[pokemon] = {};
			CUSTOMSETDEX_GS[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_C[pokemon]) CUSTOMSETDEX_C[pokemon] = {};
			CUSTOMSETDEX_C[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_RS[pokemon]) CUSTOMSETDEX_RS[pokemon] = {};
			CUSTOMSETDEX_RS[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_RSFR[pokemon]) CUSTOMSETDEX_RSFR[pokemon] = {};
			CUSTOMSETDEX_RSFR[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_RSIT[pokemon]) CUSTOMSETDEX_RSIT[pokemon] = {};
			CUSTOMSETDEX_RSIT[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_RSDE[pokemon]) CUSTOMSETDEX_RSDE[pokemon] = {};
			CUSTOMSETDEX_RSDE[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_RSES[pokemon]) CUSTOMSETDEX_RSES[pokemon] = {};
			CUSTOMSETDEX_RSES[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_RSJA[pokemon]) CUSTOMSETDEX_RSJA[pokemon] = {};
			CUSTOMSETDEX_RSJA[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_E[pokemon]) CUSTOMSETDEX_E[pokemon] = {};
			CUSTOMSETDEX_E[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_EFR[pokemon]) CUSTOMSETDEX_EFR[pokemon] = {};
			CUSTOMSETDEX_EFR[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_EIT[pokemon]) CUSTOMSETDEX_EIT[pokemon] = {};
			CUSTOMSETDEX_EIT[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_EDE[pokemon]) CUSTOMSETDEX_EDE[pokemon] = {};
			CUSTOMSETDEX_EDE[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_EES[pokemon]) CUSTOMSETDEX_EES[pokemon] = {};
			CUSTOMSETDEX_EES[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_EJA[pokemon]) CUSTOMSETDEX_EJA[pokemon] = {};
			CUSTOMSETDEX_EJA[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_FRLG[pokemon]) CUSTOMSETDEX_FRLG[pokemon] = {};
			CUSTOMSETDEX_FRLG[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_FRLGDE[pokemon]) CUSTOMSETDEX_FRLGDE[pokemon] = {};
			CUSTOMSETDEX_FRLGDE[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_FRLGES[pokemon]) CUSTOMSETDEX_FRLGES[pokemon] = {};
			CUSTOMSETDEX_FRLGES[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_FRLGJA[pokemon]) CUSTOMSETDEX_FRLGJA[pokemon] = {};
			CUSTOMSETDEX_FRLGJA[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_DP[pokemon]) CUSTOMSETDEX_DP[pokemon] = {};
			CUSTOMSETDEX_DP[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_Pl[pokemon]) CUSTOMSETDEX_Pl[pokemon] = {};
			CUSTOMSETDEX_Pl[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_HGSS[pokemon]) CUSTOMSETDEX_HGSS[pokemon] = {};
			CUSTOMSETDEX_HGSS[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_BW[pokemon]) CUSTOMSETDEX_BW[pokemon] = {};
			CUSTOMSETDEX_BW[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_B2W2[pokemon]) CUSTOMSETDEX_B2W2[pokemon] = {};
			CUSTOMSETDEX_B2W2[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_B2W2HC[pokemon]) CUSTOMSETDEX_B2W2HC[pokemon] = {};
			CUSTOMSETDEX_B2W2HC[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_XY[pokemon]) CUSTOMSETDEX_XY[pokemon] = {};
			CUSTOMSETDEX_XY[pokemon][moveset] = customsets[pokemon][moveset];
			if(!CUSTOMSETDEX_ORAS[pokemon]) CUSTOMSETDEX_ORAS[pokemon] = {};
			CUSTOMSETDEX_ORAS[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_SM[pokemon]) CUSTOMSETDEX_SM[pokemon] = {};
			CUSTOMSETDEX_SM[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_USUM[pokemon]) CUSTOMSETDEX_USUM[pokemon] = {};
			CUSTOMSETDEX_USUM[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_SS[pokemon]) CUSTOMSETDEX_SS[pokemon] = {};
			CUSTOMSETDEX_SS[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_BDSP[pokemon]) CUSTOMSETDEX_BDSP[pokemon] = {};
			CUSTOMSETDEX_BDSP[pokemon][moveset] = customsets[pokemon][moveset];
			if (!CUSTOMSETDEX_SV[pokemon]) CUSTOMSETDEX_SV[pokemon] = {};
			CUSTOMSETDEX_SV[pokemon][moveset] = customsets[pokemon][moveset]
		}
	}
	localStorage.customsets = JSON.stringify(customsets);
}

function get_held_items() {
    var all_sets = [
        {}, 
		typeof SETDEX_RBY === 'undefined' ? {} : SETDEX_RBY,
		typeof SETDEX_GSC === 'undefined' ? {} : SETDEX_GSC,
		typeof SETDEX_ADV === 'undefined' ? {} : SETDEX_ADV,
		typeof SETDEX_DPP === 'undefined' ? {} : SETDEX_DPP,
		typeof SETDEX_BW === 'undefined' ? {} : SETDEX_BW,
		typeof SETDEX_XY === 'undefined' ? {} : SETDEX_XY,
		typeof SETDEX_SM === 'undefined' ? {} : SETDEX_SM,
		typeof SETDEX_SS === 'undefined' ? {} : SETDEX_SS,
		typeof SETDEX_SV === 'undefined' ? {} : SETDEX_SV,
		typeof CUSTOMSETDEX_RB === 'undefined' ? {} : CUSTOMSETDEX_RB,
		typeof CUSTOMSETDEX_Y === 'undefined' ? {} : CUSTOMSETDEX_Y,
		typeof CUSTOMSETDEX_GS === 'undefined' ? {} : CUSTOMSETDEX_GS,
		typeof CUSTOMSETDEX_C === 'undefined' ? {} : CUSTOMSETDEX_C,
		typeof CUSTOMSETDEX_RS === 'undefined' ? {} : CUSTOMSETDEX_RS,
		typeof CUSTOMSETDEX_E === 'undefined' ? {} : CUSTOMSETDEX_E,
		typeof CUSTOMSETDEX_FRLG === 'undefined' ? {} : CUSTOMSETDEX_FRLG,
		typeof CUSTOMSETDEX_DP === 'undefined' ? {} : CUSTOMSETDEX_DP,
		typeof CUSTOMSETDEX_Pl === 'undefined' ? {} : CUSTOMSETDEX_Pl,
		typeof CUSTOMSETDEX_HGSS === 'undefined' ? {} : CUSTOMSETDEX_HGSS,
		typeof CUSTOMSETDEX_BW === 'undefined' ? {} : CUSTOMSETDEX_BW,
		typeof CUSTOMSETDEX_B2W2 === 'undefined' ? {} : CUSTOMSETDEX_B2W2,
		typeof CUSTOMSETDEX_B2W2HC === 'undefined' ? {} : CUSTOMSETDEX_B2W2HC,
		typeof CUSTOMSETDEX_XY === 'undefined' ? {} : CUSTOMSETDEX_XY,
		typeof CUSTOMSETDEX_ORAS === 'undefined' ? {} : CUSTOMSETDEX_ORAS,
		typeof CUSTOMSETDEX_SM === 'undefined' ? {} : CUSTOMSETDEX_SM,
		typeof CUSTOMSETDEX_USUM === 'undefined' ? {} : CUSTOMSETDEX_USUM,
		typeof CUSTOMSETDEX_SS === 'undefined' ? {} : CUSTOMSETDEX_SS,
		typeof CUSTOMSETDEX_BDSP === 'undefined' ? {} : CUSTOMSETDEX_BDSP,
		typeof CUSTOMSETDEX_SV === 'undefined' ? {} : CUSTOMSETDEX_SV
	];
    
    var held_items = [];

    all_sets.forEach(function(set) {
        for (const [pok_name, poks] of Object.entries(set)) {
            var pok_tr_names = Object.keys(poks);
            for (var i = 0; i < pok_tr_names.length; i++) {
                var item = poks[pok_tr_names[i]]["item"];

                held_items.push(`${item}`);
			}
		}
    });

    return held_items;
}

// Function to get box and generate HTML for draggable items
function get_box() {
	return renderPokemonBoxes();
}
		
// Function to handle the start of a drag event
function dragStart(event) {
	event.dataTransfer.setData('text/plain', event.target.id); // Set the drag data to the ID of the target
	event.target.classList.add('dragging'); // Add a class to indicate dragging
	setTimeout(() => {
		event.target.style.display = 'none'; // Hide the element to prevent duplicate display
	}, 0);
}

// Function to handle the end of a drag event
function dragEnd(event) {
	event.target.classList.remove('dragging'); // Remove the dragging class
	event.target.style.display = 'block'; // Show the element again
}

// Function to handle drag-over events
function dragOver(event) {
	event.preventDefault(); // Prevent default behavior to allow drop
	event.currentTarget.classList.add('dragover'); // Add a class to indicate the drag-over state
}

// Function to handle drop events
function drop(event) {
	event.preventDefault(); // Prevent default behavior
	const id = event.dataTransfer.getData('text/plain'); // Get the ID of the dragged element
	const draggable = document.getElementById(id); // Get the draggable element using the ID
	event.currentTarget.classList.remove('dragover'); // Remove the drag-over class
	event.currentTarget.appendChild(draggable); // Append the draggable element to the drop zone
	draggable.style.display = 'block'; // Ensure the element is visible after dropping
}

// Function to handle drag-leave events
function dragLeave(event) {
	event.currentTarget.classList.remove('dragover'); // Remove the drag-over class
}
function addSets(pokes, name) {
	var rows = pokes.split("\n");
	var currentRow;
	var currentPoke;
	var addedPokes = 0;
	var updatedPokes = 0;
	var skippedDuplicates = 0;
	var customSets = localStorage.customsets ? JSON.parse(localStorage.customsets) : {};
	var existingSetNames = {};
	var encounteredPokemon = {};
	var importedPokemon = {};
	function trackPokemonName(pokemonName) {
		var normalizedName = checkExeptions(pokemonName.trim());
		if (normalizedName) {
			encounteredPokemon[normalizedName] = true;
		}
	}
	Object.keys(customSets).forEach(function (pokemonName) {
		var normalizedName = checkExeptions(pokemonName.trim());
		var pokemonSets = customSets[pokemonName];
		Object.keys(pokemonSets).some(function (setName) {
			if (pokemonSets[setName].isCustomSet) {
				existingSetNames[normalizedName] = setName;
				return true;
			}
			return false;
		});
		if (existingSetNames[normalizedName]) {
			encounteredPokemon[normalizedName] = true;
		}
	});
	document.querySelectorAll("#team-poke-list .trainer-pok, #box-poke-list .trainer-pok, #box-poke-list2 .trainer-pok, #trash-box .trainer-pok").forEach(function (pokemon) {
		var savedName = pokemon.dataset.id || pokemon.title || "";
		trackPokemonName(savedName.split(" (")[0]);
	});
	for (var i = 0; i < rows.length; i++) {
		currentRow = rows[i].split(/[()@]/);
		for (var j = 0; j < currentRow.length; j++) {
			currentRow[j] = checkExeptions(currentRow[j].trim());
			if (calc.SPECIES[9][currentRow[j].trim()] !== undefined) {
				var pokemonName = currentRow[j].trim();
				if (importedPokemon[pokemonName]) {
					skippedDuplicates++;
					continue;
				}
				importedPokemon[pokemonName] = true;
				var isUpdate = !!existingSetNames[pokemonName];
				if (encounteredPokemon[pokemonName] && !isUpdate) {
					skippedDuplicates++;
					continue;
				}
				currentPoke = Object.assign({}, calc.SPECIES[9][pokemonName]);
				currentPoke.name = pokemonName;
				var importedGender = currentRow.slice(j + 1).map(function (part) {
					return part.trim();
				}).find(function (part) {
					return part === "M" || part === "F";
				});
				if (importedGender) currentPoke.gender = importedGender;
				currentPoke.item = getItem(currentRow, j + 1);
				currentPoke.nickname = j > 0 ? currentRow[0].trim() : "";
				currentPoke.nameProp = existingSetNames[pokemonName] || currentPoke.nickname || "Custom Set";
				currentPoke.isCustomSet = true;
				currentPoke.ability = getAbility(rows[i + 1].split(":"));
				currentPoke.teraType = getTeraType(rows[i + 1].split(":"));
				currentPoke = getStats(currentPoke, rows, i + 1);
				currentPoke = getMoves(currentPoke, rows, i);
				addToDex(currentPoke);
				existingSetNames[pokemonName] = currentPoke.nameProp;
				encounteredPokemon[pokemonName] = true;
				if (isUpdate) {
					updatedPokes++;
				} else {
					addedPokes++;
				}
			}
		}
	}
	if (addedPokes + updatedPokes > 0) {
		get_box()
		alert("Successfully imported " + addedPokes + " new Pokémon and updated " + updatedPokes + " existing Pokémon." +
			(skippedDuplicates ? " Skipped " + skippedDuplicates + " duplicate Pokémon." : ""));
	} else if (skippedDuplicates > 0) {
		alert("No Pokémon imported or updated; all were duplicates.");
	} else {
		alert("No sets imported, please check your syntax and try again");
	}	
}

function checkExeptions(poke) {
	switch (poke) {
	case 'Aegislash':
		poke = "Aegislash-Blade";
		break;
	case 'Basculin-Blue-Striped':
		poke = "Basculin";
		break;
	case 'Gastrodon-East':
		poke = "Gastrodon";
		break;
	case 'Mimikyu-Busted-Totem':
		poke = "Mimikyu-Totem";
		break;
	case 'Mimikyu-Busted':
		poke = "Mimikyu";
		break;
	case 'Pikachu-Belle':
	case 'Pikachu-Cosplay':
	case 'Pikachu-Libre':
	case 'Pikachu-Original':
	case 'Pikachu-Partner':
	case 'Pikachu-PhD':
	case 'Pikachu-Pop-Star':
	case 'Pikachu-Rock-Star':
		poke = "Pikachu";
		break;
	case 'Vivillon-Fancy':
	case 'Vivillon-Pokeball':
		poke = "Vivillon";
		break;
	case 'Florges-White':
	case 'Florges-Blue':
	case 'Florges-Orange':
	case 'Florges-Yellow':
		poke = "Florges";
		break;
	case 'Shellos-East':
		poke = "Shellos";
		break;
	case 'Deerling-Summer':
	case 'Deerling-Autumn':
	case 'Deerling-Winter':
		poke = "Deerling";
		break;
	}
	return poke;

}

$(allPokemon("#importedSets")).click(function () {
	var pokeID = $(this).parent().parent().prop("id");
	var showCustomSets = $(this).prop("checked");
	if (showCustomSets) {
		loadCustomList(pokeID);
	} else {
		loadDefaultLists();
	}
});

$(document).ready(function () {
	var customSets;
	placeBsBtn();
	if (localStorage.customsets) {
		customSets = JSON.parse(localStorage.customsets);
		updateDex(customSets);
		get_box();
		$(allPokemon("#importedSetsOptions")).css("display", "flex");
	} else {
		loadDefaultLists();
	}

});

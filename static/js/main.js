/* ==========================================================================
   WEBGIS SEISMIK - MAIN JAVASCRIPT (NAVIGASI LENGKAP, CRUD & MEASURE CLEAN)
   ========================================================================== */

   const HSE_SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQZa0Yw0Jjcg0dVWp6yQIoqvb5OaxpMmsFH9c7hizyN9hBLLVO9VT9u_BrnJ3AQu9WsempAjxDZQ9JL/pub?gid=0&single=true&output=csv";

   // Variabel global master data
   window._masterGabungData = null;
   window._masterOffsetData = null;
   
   // Helper Referensi Peta Aktif
   function getActiveMap() {
       return window.currentMap || window.map || null;
   }
   
   // --------------------------------------------------------------------------
   // 0. PRELOAD MASTER DATA GEOJSON
   // --------------------------------------------------------------------------
   (function preloadGabungData() {
       fetch('/static/gabung_leaflet.geojson')
           .then(res => {
               if (!res.ok) throw new Error("Gagal meload gabung_leaflet.geojson");
               return res.json();
           })
           .then(data => {
               window._masterGabungData = data;
               console.log("Master file gabung_leaflet.geojson berhasil dimuat di background!");
           })
           .catch(err => console.warn("Peringatan master file gabung:", err));
   })();
   
   // --------------------------------------------------------------------------
   // 1. PEMUATAN & RENDER LAYER OFFSET & COMPEN (FIXED TOTAL LABEL)
   // --------------------------------------------------------------------------
   window.loadOffsetAndCompenLayer = function () {
       fetch('/static/Offset_kompen_leaflet.geojson')
           .then(res => {
               if (!res.ok) throw new Error("Gagal meload Offset_kompen_leaflet.geojson");
               return res.json();
           })
           .then(data => {
               window._masterOffsetData = data;
               const totalPoin = data.features ? data.features.length : 0;
               console.log(`Master file Offset_kompen_leaflet.geojson berhasil dimuat! Total: ${totalPoin} titik`);
   
               const activeMap = getActiveMap();
   
               // Fungsi untuk mengganti teks dan memasang total secara presisi
               const updateLayerLabel = () => {
                   const labels = document.querySelectorAll('.leaflet-control-layers-overlays label');
                   labels.forEach(lbl => {
                       if (lbl.textContent.includes('Offset & Kompen') || lbl.textContent.includes('East Bor')) {
                           const checkbox = lbl.querySelector('input[type="checkbox"]');
                           const isChecked = checkbox ? checkbox.checked : true;
   
                           lbl.innerHTML = '';
   
                           const newCheckbox = document.createElement('input');
                           newCheckbox.type = 'checkbox';
                           newCheckbox.className = 'leaflet-control-layers-selector';
                           newCheckbox.checked = isChecked;
   
                           newCheckbox.onchange = function () {
                               if (newCheckbox.checked) {
                                   if (typeof offsetLayerGroup !== 'undefined' && offsetLayerGroup && activeMap) {
                                       offsetLayerGroup.addTo(activeMap);
                                   }
                               } else {
                                   if (typeof offsetLayerGroup !== 'undefined' && offsetLayerGroup && activeMap) {
                                       activeMap.removeLayer(offsetLayerGroup);
                                   }
                               }
                           };
   
                           lbl.appendChild(newCheckbox);
   
                           const spanTeks = document.createElement('span');
                           spanTeks.innerHTML = ` East Bor <span style="color:#d32f2f; font-weight:bold;">(${totalPoin})</span>`;
                           lbl.appendChild(spanTeks);
                       }
                   });
               };
   
               updateLayerLabel();
               setTimeout(updateLayerLabel, 400);
               setTimeout(updateLayerLabel, 1000);
   
               if (typeof offsetLayerGroup !== 'undefined' && offsetLayerGroup) {
                   offsetLayerGroup.clearLayers();
               }
   
               if (activeMap && typeof L !== 'undefined') {
                   if (typeof offsetLayerGroup !== 'undefined' && offsetLayerGroup) {
                       const geoJsonLayer = L.geoJSON(data, {
                           pointToLayer: function (feature, latlng) {
                               return L.circleMarker(latlng, {
                                   radius: 4.5,
                                   fillColor: "#ff0000",
                                   color: "#ff0000",
                                   weight: 0,
                                   fillOpacity: 1.0
                               });
                           },
                           onEachFeature: function (feature, layer) {
                               const props = feature.properties || {};
                               const idTeoritik = props.id_teoritik || props.id_teoriti || props.FID || "-";
                               const offsetText = props.Offset || "Normal";
                               const jarakVal = props.Jarak_Offset || "0";
                               const compenVal = props.Compen || "0";
                               const infoJarak = (jarakVal !== "0" && jarakVal !== "") ? ` (${jarakVal} m)` : "";
   
                               layer.bindPopup(`
                                   <div style="font-size:11px; font-family:sans-serif; line-height: 1.5;">
                                       <b>📍 Info Offset & Compen</b><br>
                                       <b>Id_teoritik :</b> <span style="color:#d32f2f; font-weight:bold;">${idTeoritik}</span><br>
                                       <b>Offset :</b> ${offsetText}${infoJarak}<br>
                                       <b>Kompen ke:</b> ${compenVal}
                                   </div>
                               `);
                           }
                       });
   
                       offsetLayerGroup.addLayer(geoJsonLayer);
                   }
   
                   console.log(`Berhasil merender ${totalPoin} titik offset & compen ke layer utama.`);
               }
           })
           .catch(err => console.warn("Peringatan load offset layer:", err));
   };
   
   // --------------------------------------------------------------------------
   // 1B. PEMUATAN & RENDER LAYER JALUR PIPA (/static/Jalur_Pipa_leaflet.geojson)
   // --------------------------------------------------------------------------
   window.loadJalurPipaLayer = function () {
       if (typeof groupJalurPipa === 'undefined' || !groupJalurPipa) {
           console.warn("groupJalurPipa belum terdefinisi di index.html");
           return;
       }
   
       fetch('/static/Jalur_Pipa_leaflet.geojson')
           .then(res => {
               if (!res.ok) throw new Error(`Gagal memuat Jalur_Pipa_leaflet.geojson (HTTP ${res.status})`);
               return res.json();
           })
           .then(data => {
               groupJalurPipa.clearLayers();
   
               const geoJsonLayer = L.geoJSON(data, {
                   style: function () {
                       return {
                           color: "#ff5722",
                           weight: 3,
                           opacity: 0.95,
                           fillColor: "#ff7043",
                           fillOpacity: 0.3
                       };
                   },
                   pointToLayer: function (feature, latlng) {
                       return L.circleMarker(latlng, {
                           radius: 5,
                           fillColor: "#ff5722",
                           color: "#ffffff",
                           weight: 1,
                           fillOpacity: 0.95
                       });
                   },
                   onEachFeature: function (feature, layer) {
                       const props = feature.properties || {};
                       const judul = props.nama || props.name || props.keterangan || props.KML_FOLDER || "Jalur Pipa";
                       const detailProps = Object.entries(props)
                           .map(([key, val]) => `<b>${key}:</b> ${val ?? '-'}`)
                           .join("<br>");
   
                       layer.bindPopup(`
                           <div style="font-size:11px; font-family:sans-serif; line-height:1.5;">
                               <b>🔧 ${judul}</b><br>
                               ${detailProps || "Tidak ada atribut"}
                           </div>
                       `);
                   }
               });
   
               groupJalurPipa.addLayer(geoJsonLayer);
               console.log(`Layer Jalur Pipa termuat: ${data.features ? data.features.length : 0} fitur.`);
           })
           .catch(err => console.warn("Peringatan load Jalur_Pipa_leaflet.geojson:", err));
   };
   
   // --------------------------------------------------------------------------
   // 2. LOGIKA HSE BOARD (GOOGLE SHEETS INTEGRATION)
   // --------------------------------------------------------------------------
   function renderDigits(value) {
       if (value === undefined || value === null || value === "") {
           return '<span class="hse-digit-box">0</span>';
       }
       return String(value).trim().split('').map(char => {
           if (char === ' ') return '&nbsp;';
           return `<span class="hse-digit-box">${char}</span>`;
       }).join('');
   }
   
   window.loadHseData = function () {
       fetch(HSE_SHEET_CSV_URL)
           .then(response => {
               if (!response.ok) throw new Error("Gagal mengambil data dari Google Sheets");
               return response.text();
           })
           .then(csvText => {
               const lines = csvText.split('\n');
               const data = {};
   
               lines.forEach(line => {
                   const parts = line.split(',');
                   if (parts.length >= 2) {
                       const rawKey = parts[0].trim().toLowerCase();
                       const cleanKey = rawKey.replace(/[^a-z0-9]/g, '');
                       const value = parts[1].trim();
   
                       data[rawKey] = value;
                       data[cleanKey] = value;
                   }
               });
   
               const getVal = (...keys) => {
                   for (let k of keys) {
                       const normalized = k.toLowerCase().replace(/[^a-z0-9]/g, '');
                       if (data[normalized] !== undefined) return data[normalized];
                       if (data[k.toLowerCase()] !== undefined) return data[k.toLowerCase()];
                   }
                   return "0";
               };
   
               if (document.getElementById('hse-date'))     document.getElementById('hse-date').innerHTML     = renderDigits(getVal('date'));
               if (document.getElementById('hse-day'))      document.getElementById('hse-day').innerHTML      = renderDigits(getVal('day'));
               if (document.getElementById('hse-pob'))      document.getElementById('hse-pob').innerHTML      = renderDigits(getVal('pob'));
               if (document.getElementById('hse-manhours')) document.getElementById('hse-manhours').innerHTML = renderDigits(getVal('manhours'));
               if (document.getElementById('hse-fat'))      document.getElementById('hse-fat').innerHTML      = renderDigits(getVal('fat'));
               if (document.getElementById('hse-lti'))      document.getElementById('hse-lti').innerHTML      = renderDigits(getVal('lti'));
               if (document.getElementById('hse-rwc'))      document.getElementById('hse-rwc').innerHTML      = renderDigits(getVal('rwc'));
               if (document.getElementById('hse-mtc'))      document.getElementById('hse-mtc').innerHTML      = renderDigits(getVal('mtc'));
               if (document.getElementById('hse-fac'))      document.getElementById('hse-fac').innerHTML      = renderDigits(getVal('fac'));
               if (document.getElementById('hse-nm'))       document.getElementById('hse-nm').innerHTML       = renderDigits(getVal('nm'));
               if (document.getElementById('hse-uauc'))     document.getElementById('hse-uauc').innerHTML     = renderDigits(getVal('ua_uc', 'ua/uc', 'uauc', 'ua uc', 'ua_uc_total'));
           })
           .catch(err => console.warn("Peringatan HSE Board:", err));
   };
   
   // --------------------------------------------------------------------------
   // 3. TOGGLE MODAL PANELS
   // --------------------------------------------------------------------------
   window.toggleHseBoard = function () {
       const hsePanel = document.getElementById("hse-board") ||
                        document.getElementById("hseBoardModal") ||
                        document.querySelector(".hse-board-modal");
   
       if (hsePanel) {
           const isHidden = window.getComputedStyle(hsePanel).display === "none";
           if (isHidden) {
               hsePanel.style.display = "block";
               if (typeof window.loadHseData === 'function') window.loadHseData();
           } else {
               hsePanel.style.display = "none";
           }
       }
   };
   
   window.toggleNavMenu = function () {
       const navPanel = document.getElementById("navMenuPanel") || document.querySelector(".nav-menu-panel");
       if (navPanel) {
           const isHidden = window.getComputedStyle(navPanel).display === "none";
           navPanel.style.display = isHidden ? "flex" : "none";
       }
   };
   
   window.togglePanelPoin = function () {
       const panel = document.getElementById('panel-edit-data');
       if (panel) {
           const isHidden = panel.style.display === 'none' || panel.style.display === '';
           panel.style.display = isHidden ? 'block' : 'none';
       }
   };
   
   // --------------------------------------------------------------------------
   // 4. FUNGSI NAVIGASI & GARIS
   // --------------------------------------------------------------------------
   window.drawNavigationLine = function (targetLat, targetLng, pointName) {
       const activeMap = getActiveMap();
       if (!activeMap) return alert("Peta belum siap!");
   
       const navMode = document.getElementById("navModeSelect")?.value || "straight";
   
       if (!window.userLatLng) {
           window.userLatLng = { lat: targetLat - 0.005, lng: targetLng - 0.005 };
   
           if (window.userMarker) activeMap.removeLayer(window.userMarker);
           window.userMarker = L.marker([window.userLatLng.lat, window.userLatLng.lng])
               .addTo(activeMap)
               .bindPopup("<b>📍 Posisi Acuan Awal</b>")
               .openPopup();
       }
   
       if (typeof window.clearAllNavigation === 'function') {
           window.clearAllNavigation();
       }
   
       if (navMode === "road" && typeof L.Routing !== 'undefined') {
           try {
               window.routingControl = L.Routing.control({
                   waypoints: [
                       L.latLng(window.userLatLng.lat, window.userLatLng.lng),
                       L.latLng(targetLat, targetLng)
                   ],
                   routeWhileDragging: false,
                   addWaypoints: false,
                   draggableWaypoints: false,
                   fitSelectedRoutes: true,
                   createLine: function (router, routes) {
                       return L.Routing.line(router, routes, {
                           styles: [{ color: '#ff1493', opacity: 0.9, weight: 6 }]
                       });
                   },
                   createMarker: function () { return null; }
               }).addTo(activeMap);
           } catch (err) {
               drawDirectLine(window.userLatLng, targetLat, targetLng, pointName);
           }
       } else {
           drawDirectLine(window.userLatLng, targetLat, targetLng, pointName);
       }
   };
   
   function drawDirectLine(startLatLng, targetLat, targetLng, pointName) {
       const activeMap = getActiveMap();
       if (!activeMap) return;
   
       const startPoint = L.latLng(startLatLng.lat, startLatLng.lng);
       const targetPoint = L.latLng(targetLat, targetLng);
   
       const distanceMeter = startPoint.distanceTo(targetPoint);
       const distanceText = distanceMeter >= 1000
           ? (distanceMeter / 1000).toFixed(3) + " km"
           : Math.round(distanceMeter) + " m";
   
       if (window.navigationLine) {
           activeMap.removeLayer(window.navigationLine);
       }
   
       window.navigationLine = L.polyline([startPoint, targetPoint], {
           color: '#ff00ff',
           weight: 4,
           opacity: 0.9,
           dashArray: '8, 8'
       }).addTo(activeMap);
   
       window.navigationLine.bringToFront();
   
       window.navigationLine.bindPopup(`
           <div style="font-size:11px; font-family:sans-serif;">
               <b>🧭 Garis Lurus Ke Target</b><br>
               <b>ID Poin:</b> ${pointName}<br>
               <b>Jarak Direct:</b> <span style="color:#ff00ff; font-weight:bold;">${distanceText}</span>
           </div>
       `).openPopup();
   
       const resBox = document.getElementById("navResultBox");
       const resText = document.getElementById("navResultText");
       if (resBox && resText) {
           resBox.style.display = "block";
           resText.innerHTML = `<b>Target:</b> ${pointName} | <b>Jarak:</b> ${distanceText}`;
       }
   
       activeMap.fitBounds(window.navigationLine.getBounds(), { padding: [80, 80] });
   }
   
   // --------------------------------------------------------------------------
   // 5. EXPORT DATA PRODUKSI DENGAN PASSWORD PROTEKSI
   // --------------------------------------------------------------------------
   window.exportDataProduksi = async function () {
       const password = prompt("🔒 Masukkan Password Keamanan untuk Export Data Produksi:");
       if (password === null) return;
   
       const PASSWORD_RAHASIA = "lamturo9721";
   
       if (password !== PASSWORD_RAHASIA) {
           alert("❌ Password salah! Akses export ditolak.");
           return;
       }
   
       alert("✅ Password benar! Mengambil data produksi dari database...");
   
       try {
           const { data, error } = await supabaseClient
               .from('nama_tabel_produksi')
               .select('tanggal, kru, line, tr_awal, tr_akhir')
               .order('tanggal', { ascending: false });
   
           if (error) throw error;
   
           if (!data || data.length === 0) {
               alert("⚠️ Tidak ada data produksi yang ditemukan di database.");
               return;
           }
   
           let csvContent = "data:text/csv;charset=utf-8,Tanggal,Kru,Line,TR Awal,TR Akhir\n";
           data.forEach(row => {
               csvContent += `"${row.tanggal}","${row.kru}","${row.line}","${row.tr_awal}","${row.tr_akhir}"\n`;
           });
   
           const encodedUri = encodeURI(csvContent);
           const link = document.createElement("a");
           link.setAttribute("href", encodedUri);
           link.setAttribute("download", `Laporan_Produksi_${new Date().toISOString().slice(0, 10)}.csv`);
           document.body.appendChild(link);
           link.click();
           document.body.removeChild(link);
   
           alert(`✅ Berhasil meng-export ${data.length} baris data produksi!`);
       } catch (err) {
           console.error("Gagal export data:", err);
           alert("⚠️ Terjadi kesalahan saat menarik data dari database.");
       }
   };
   
  // --------------------------------------------------------------------------
// 6. UPLOAD DATA OFFSET & COMPEN
// --------------------------------------------------------------------------
window.processOffsetUpload = async function () {
  const targetBlock = document.getElementById('offsetTargetBlock')?.value;
  const fileInput = document.getElementById('offsetCsvFile')?.files[0];

  if (!targetBlock) {
      alert("⚠️ Silakan pilih blok terlebih dahulu!");
      return;
  }

  if (!fileInput) {
      alert("⚠️ Silakan pilih file CSV offset terlebih dahulu!");
      return;
  }

  alert(`⏳ Memproses file CSV untuk ${targetBlock}...`);

  const reader = new FileReader();
  reader.readAsText(fileInput);

  reader.onload = async function (e) {
      try {
          const text = e.target.result;
          const lines = text.split(/\r\n|\n/);
          let features = [];

          for (let lineStr of lines) {
              const cleanLine = lineStr.trim();
              if (!cleanLine || cleanLine.startsWith("#") || cleanLine.toLowerCase().includes("id") || cleanLine.toLowerCase().includes("newx")) continue;

              const parts = cleanLine.split(/,|\t|;/).map(item => item.replace(/^"|"$/g, '').trim());
              if (parts.length < 4) continue;

              const rawId = parseFloat(parts[0]);
              const newX = parseFloat(parts[1]);
              const newY = parseFloat(parts[2]);
              const newZ = parseFloat(parts[3]);
              const newId = parts[4] ? parts[4] : parts[0];
              const offsetVal = parts[5] || "Normal";
              const jarakOffsetVal = parts[6] || "0";
              const compenVal = parts[7] || "0";

              if (isNaN(rawId) || isNaN(newX) || isNaN(newY)) continue;

              features.push({
                  "type": "Feature",
                  "geometry": { "type": "Point", "coordinates": [newX, newY] },
                  "properties": {
                      "id_teoritik": rawId,
                      "new_id": String(newId),
                      "z": newZ,
                      "Offset": offsetVal,
                      "Jarak_Offset": jarakOffsetVal,
                      "Compen": compenVal,
                      "block": targetBlock
                  }
              });
          }

          if (features.length === 0) {
              alert("⚠️ Tidak ada data koordinat valid yang terbaca dari file CSV!");
              return;
          }

          const geojsonObj = { "type": "FeatureCollection", "features": features };

          const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(geojsonObj, null, 2));
          const downloadAnchor = document.createElement('a');
          downloadAnchor.setAttribute("href", dataStr);
          downloadAnchor.setAttribute("download", `offset_leaflet_${targetBlock}.geojson`);
          document.body.appendChild(downloadAnchor);
          downloadAnchor.click();
          downloadAnchor.remove();

          alert(`✅ Berhasil! Memproses ${features.length} titik dan file GeoJSON telah diunduh otomatis.`);
          document.getElementById('offsetCsvFile').value = "";

          const activeMap = getActiveMap();
          if (typeof L !== 'undefined' && activeMap) {
              L.geoJSON(geojsonObj, {
                  pointToLayer: function (feature, latlng) {
                      return L.circleMarker(latlng, {
                          radius: 4.5,
                          fillColor: "#ff0000",
                          color: "#ff0000",
                          weight: 0,
                          fillOpacity: 1.0
                      });
                  },
                  onEachFeature: function (feature, layer) {
                      const props = feature.properties || {};
                      const idTeoritik = props.id_teoritik || "-";
                      const offsetText = props.Offset || "Normal";
                      const jarakVal = props.Jarak_Offset || "0";
                      const compenVal = props.Compen || "0";
                      const infoJarak = (jarakVal !== "0" && jarakVal !== "") ? ` (${jarakVal} m)` : "";

                      layer.bindPopup(`
                          <div style="font-size:11px; font-family:sans-serif; line-height: 1.5;">
                              <b>📍 Info Offset & Compen</b><br>
                              <b>Id_teoritik :</b> <span style="color:#d32f2f; font-weight:bold;">${idTeoritik}</span><br>
                              <b>Offset :</b> ${offsetText}${infoJarak}<br>
                              <b>Kompen ke:</b> ${compenVal}
                          </div>
                      `);
                  }
              }).addTo(activeMap);
          }
      } catch (err) {
          console.error("Error parsing CSV:", err);
          alert("⚠️ Terjadi kesalahan saat memproses file CSV.");
      }
  };
};

// --------------------------------------------------------------------------
// 7. KELOLA DATA POIN SUPABASE
// --------------------------------------------------------------------------
window.simpanPoinData = async function () {
  const tanggal = document.getElementById('input-tanggal')?.value;
  const line = document.getElementById('input-line')?.value;
  const tr = document.getElementById('input-tr')?.value;
  const statusInput = document.getElementById('input-status')?.value;

  if (!line || !tr) {
      alert('⚠️ Mohon lengkapi Nomor Line dan Nomor TR!');
      return;
  }

  const updatePayload = { 'drilling': statusInput };
  if (tanggal) updatePayload['tanggal'] = tanggal;

  const { error } = await supabaseClient
      .from('progress_seismik')
      .update(updatePayload)
      .match({ line: String(line), tr: Number(tr) });

  if (error) {
      alert('❌ Gagal memperbarui: ' + error.message);
  } else {
      alert(`✅ Progress Line ${line} TR ${tr} berhasil diperbarui!`);
      if (typeof muatDataPeta === 'function') muatDataPeta();
      if (typeof fetchCloudProgress === 'function') await fetchCloudProgress();
  }
};

window.jalankanHapusPoin = async function () {
  const lineTarget = document.getElementById('input-line')?.value;
  const trTarget = document.getElementById('input-tr')?.value;

  if (!lineTarget || !trTarget) {
      alert('⚠️ Mohon isi nomor Line dan Nomor TR yang ingin dihapus!');
      return;
  }

  if (!confirm(`Yakin ingin menghapus data Line ${lineTarget} TR ${trTarget} dari database?`)) return;

  const { error } = await supabaseClient
      .from('progress_seismik')
      .delete()
      .match({ line: String(lineTarget), tr: Number(trTarget) });

  if (error) {
      alert('❌ Gagal menghapus: ' + error.message);
  } else {
      alert('✅ Poin berhasil dihapus dari database!');
      if (typeof muatDataPeta === 'function') muatDataPeta();
  }
};

// --------------------------------------------------------------------------
// 8. FITUR UKUR JARAK (FIX: ANTI-TEMBUS KLIK PANEL)
// --------------------------------------------------------------------------
let measureActive = false;
let measurePoints = [];
let measureLayerGroup = null;

window.mulaiUkurJarak = function (event) {
  if (event) {
      event.stopPropagation();
      event.preventDefault();
  }

  const activeMap = getActiveMap();
  if (!activeMap) return;

  if (!measureLayerGroup) {
      measureLayerGroup = L.layerGroup().addTo(activeMap);
  }

  measureActive = !measureActive;
  const btn = document.querySelector("button[onclick*='mulaiUkurJarak']");

  if (measureActive) {
      if (btn) {
          btn.style.backgroundColor = "#e65100";
          btn.innerHTML = "🛑 Hentikan Ukur";
      }

      measurePoints = [];
      measureLayerGroup.clearLayers();

      activeMap.off('click', onMapClickMeasure);

      setTimeout(() => {
          if (measureActive) {
              activeMap.on('click', onMapClickMeasure);
          }
      }, 100);
  } else {
      if (btn) {
          btn.style.backgroundColor = "#ff9800";
          btn.innerHTML = "📏 Ukur Jarak";
      }

      activeMap.off('click', onMapClickMeasure);
      measureLayerGroup.clearLayers();
      measurePoints = [];
  }
};

function onMapClickMeasure(e) {
  if (!measureActive) return;

  if (e.originalEvent) {
      e.originalEvent.stopPropagation();
  }

  measurePoints.push(e.latlng);
  measureLayerGroup.clearLayers();

  measurePoints.forEach((latlng) => {
      L.circleMarker(latlng, {
          radius: 5,
          color: '#00e676',
          fillColor: '#00e676',
          fillOpacity: 1
      }).addTo(measureLayerGroup);
  });

  if (measurePoints.length > 1) {
      const polyline = L.polyline(measurePoints, {
          color: '#ff9800',
          weight: 4,
          dashArray: '5, 5'
      }).addTo(measureLayerGroup);

      let totalDistance = 0;
      for (let i = 0; i < measurePoints.length - 1; i++) {
          totalDistance += measurePoints[i].distanceTo(measurePoints[i + 1]);
      }

      let jarakStr = totalDistance >= 1000
          ? (totalDistance / 1000).toFixed(3) + " km"
          : totalDistance.toFixed(1) + " meter";

      polyline.bindPopup(`<b>📏 Total Jarak:</b> <span style="color:#d32f2f; font-weight:bold; font-size:13px;">${jarakStr}</span>`).openPopup();
  }
}

// --------------------------------------------------------------------------
// 9. INISIALISASI DOM & EVENT LISTENERS
// --------------------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {
  console.log("JavaScript main.js (Safe Nav & Cleaned Version) berhasil dimuat!");

  // Muat data HSE, Layer Offset, dan Layer Jalur Pipa saat pertama kali buka
  window.loadHseData();
  window.loadOffsetAndCompenLayer();
  setTimeout(() => {
      window.loadJalurPipaLayer();
  }, 200);

  const btnClose = document.getElementById("btn-close-nav-panel");
  const navPanel = document.getElementById("navMenuPanel");
  const btnStartNav = document.getElementById("btn-start-nav");

  if (btnClose && navPanel) {
      btnClose.onclick = () => navPanel.style.display = "none";
  }

  if (btnStartNav) {
      btnStartNav.addEventListener("click", () => {
          const targetQuery = prompt("Masukkan Kode Tujuan Navigasi (Contoh: FieldCamp JMS, 1101860vib):");
          if (!targetQuery) return;

          if (!window._masterGabungData || !window._masterGabungData.features) {
              alert("⚠️ Data peta sedang dimuat, mohon tunggu sebentar lalu coba lagi.");
              return;
          }

          let destLatLng = null;
          let destName = targetQuery;
          const geojson = window._masterGabungData;
          const cleanQuery = targetQuery.toLowerCase().replace(/[^a-z0-9]/g, "");

          if (!cleanQuery) {
              alert("⚠️ Masukkan kata kunci yang valid!");
              return;
          }

          for (let f of geojson.features) {
              const p = f.properties || {};
              const rawKode = String(p.kode || p.KODE || "");
              const rawKet  = String(p.Keterangan || p.KETERANGAN || "");
              const cleanKode = rawKode.toLowerCase().replace(/[^a-z0-9]/g, "");
              const cleanKet  = rawKet.toLowerCase().replace(/[^a-z0-9]/g, "");

              if (cleanKode.includes(cleanQuery) || cleanKet.includes(cleanQuery)) {
                  if (f.geometry && f.geometry.coordinates) {
                      const coords = f.geometry.coordinates;
                      destLatLng = L.latLng(coords[1], coords[0]);
                      destName = rawKode || rawKet || targetQuery;
                      break;
                  }
              }
          }

          if (destLatLng) {
              window.drawNavigationLine(destLatLng.lat, destLatLng.lng, destName);
          } else {
              alert(`⚠️ Kode atau objek "${targetQuery}" tidak ditemukan di master file!`);
          }
      });
  }
});

// --------------------------------------------------------------------------
// REKAP INVENTORY POIN (EAST: SP_Vibro_east | CENTRAL & WEST: Vibro per Blok)
// --------------------------------------------------------------------------
window._inventorySourceCache = {
  loaded: false,
  blocks: { east: {}, central: {}, west: {} },
  vibroByBlock: { east: 0, central: 0, west: 0 },
  vibroUnmatched: 0
};

window._vibroShotGeojsonCache = null;
window._vibroByBlockCache = { east: null, central: null, west: null };

const VIBRO_URLS_BY_BLOCK = {
  east: [
    "/static/SP_Vibro_east_leaflet.geojson",
    "/static/sp_vibro_east_leaflet.geojson",
    "/static/SP_Partes_leaflet.geojson",
    "/static/sp_partes_leaflet.geojson",
    "/static/geojson/SP_Vibro_east_leaflet.geojson"
  ],
  central: [
    "/static/Vibro_central_leaflet.geojson",
    "/static/vibro_central_leaflet.geojson",
    "/static/Vibro_central_leaflef.geojson",
    "/static/geojson/Vibro_central_leaflet.geojson"
  ],
  west: [
    "/static/vibro_west_leaflet.geojson",
    "/static/Vibro_west_leaflet.geojson",
    "/static/vibro_west_leaflet.geojason",
    "/static/geojson/vibro_west_leaflet.geojson"
  ]
};

function normalizeInvLine(rawLine) {
  if (rawLine === undefined || rawLine === null) return "-";
  const s = String(rawLine).trim().replace(/^0+/, "");
  return s || "-";
}

function extractInvLineFromProps(props) {
  if (!props) return "-";
  const raw =
    props.Line ??
    props.line ??
    props.LINE ??
    props.Line_Name ??
    props.LINE_NAME ??
    props.LINE_NO ??
    "";
  return normalizeInvLine(raw);
}

function isExactDotFive(val) {
  if (val === undefined || val === null || val === "") return false;
  const str = String(val).trim().replace(",", ".");
  if (!str) return false;

  if (/^\d+\.5$/.test(str)) return true;

  const num = Number(str);
  if (!isNaN(num) && Number.isFinite(num)) {
    return Math.abs(Math.abs(num % 1) - 0.5) < 1e-6;
  }
  return false;
}

function normalizeDotFiveToken(val) {
  if (!isExactDotFive(val)) return "";
  const str = String(val).trim().replace(",", ".");
  const num = Number(str);
  if (!isNaN(num) && Number.isFinite(num)) {
    return num.toFixed(1);
  }
  return str;
}

function getTheoSpIdToken(props) {
  if (!props) return "";
  if (isExactDotFive(props.ID)) return normalizeDotFiveToken(props.ID);
  if (isExactDotFive(props.id)) return normalizeDotFiveToken(props.id);
  if (isExactDotFive(props.NEWID)) return normalizeDotFiveToken(props.NEWID);
  if (isExactDotFive(props.Tr)) return normalizeDotFiveToken(props.Tr);
  if (isExactDotFive(props.tr)) return normalizeDotFiveToken(props.tr);
  return "";
}

function getOffsetSpToken(props) {
  if (!props) return "";
  if (isExactDotFive(props.id_teoritik)) return normalizeDotFiveToken(props.id_teoritik);
  if (isExactDotFive(props.id_teoriti)) return normalizeDotFiveToken(props.id_teoriti);
  if (isExactDotFive(props.ID)) return normalizeDotFiveToken(props.ID);
  if (isExactDotFive(props.id)) return normalizeDotFiveToken(props.id);
  if (isExactDotFive(props.Tr)) return normalizeDotFiveToken(props.Tr);
  return "";
}

async function fetchInventoryJsonOptional(url) {
  try {
    const finalUrl =
      typeof resolveGeoJsonUrl === "function"
        ? resolveGeoJsonUrl(url)
        : url;
    const res = await fetch(finalUrl);
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  }
}

async function loadSingleBlockVibroFile(blockKey, forceReload = false) {
  if (window._vibroByBlockCache[blockKey] && !forceReload) {
    return window._vibroByBlockCache[blockKey];
  }

  const urls = VIBRO_URLS_BY_BLOCK[blockKey] || [];
  let jsonData = null;
  let usedUrl = null;

  for (const url of urls) {
    const candidate = await fetchInventoryJsonOptional(url);
    if (candidate && Array.isArray(candidate.features)) {
      jsonData = candidate;
      usedUrl = url;
      break;
    }
  }

  if (!jsonData) {
    const emptyPayload = { url: null, total: 0, features: [] };
    window._vibroByBlockCache[blockKey] = emptyPayload;
    return emptyPayload;
  }

  const validFeatures = jsonData.features.filter(
    (f) => f && f.geometry && f.geometry.coordinates
  );

  const payload = {
    url: usedUrl,
    total: validFeatures.length,
    features: validFeatures
  };

  window._vibroByBlockCache[blockKey] = payload;
  console.log(`⚡ Vibro [${blockKey}] termuat (${usedUrl}): ${validFeatures.length} titik.`);
  return payload;
}

async function loadSpPartesVibroData(forceReload = false) {
  if (window._vibroShotGeojsonCache && !forceReload) {
    return window._vibroShotGeojsonCache;
  }

  const [eastPayload, centralPayload, westPayload] = await Promise.all([
    loadSingleBlockVibroFile("east", forceReload),
    loadSingleBlockVibroFile("central", forceReload),
    loadSingleBlockVibroFile("west", forceReload)
  ]);

  const combinedFeatures = [
    ...(eastPayload?.features || []),
    ...(centralPayload?.features || []),
    ...(westPayload?.features || [])
  ];

  const summary = {
    byBlockPayload: {
      east: eastPayload,
      central: centralPayload,
      west: westPayload
    },
    total: combinedFeatures.length,
    features: combinedFeatures
  };

  window._vibroShotGeojsonCache = summary;
  return summary;
}

function buildVibroIndexFromBlockPayloads(vibroSummary) {
  const byBlock = { east: 0, central: 0, west: 0 };
  const byBlockLine = { east: {}, central: {}, west: {} };
  let unmatchedCount = 0;

  ["east", "central", "west"].forEach((bKey) => {
    const feats = vibroSummary?.byBlockPayload?.[bKey]?.features || [];
    byBlock[bKey] = feats.length;

    feats.forEach((feat) => {
      const p = feat.properties || {};
      const line = extractInvLineFromProps(p);
      if (line === "-") {
        unmatchedCount += 1;
        return;
      }
      byBlockLine[bKey][line] = (byBlockLine[bKey][line] || 0) + 1;
    });
  });

  return { byBlock, byBlockLine, unmatchedCount };
}

function getActiveVibroDisplayValue() {
  const selectEl = document.getElementById("inventoryBlockSelect");
  const selectedBlock = selectEl?.value || "east";
  if (
    window._inventorySourceCache?.loaded &&
    typeof window._inventorySourceCache.vibroByBlock?.[selectedBlock] === "number"
  ) {
    return window._inventorySourceCache.vibroByBlock[selectedBlock];
  }
  if (typeof window._vibroByBlockCache?.[selectedBlock]?.total === "number") {
    return window._vibroByBlockCache[selectedBlock].total;
  }
  return null;
}

function findVibroShotRowElement() {
  const directById = document.getElementById("inv-vibro-shot");
  if (directById) return directById;

  const candidates = Array.from(
    document.querySelectorAll("tr, .summary-row, .rekap-row, .info-row, div")
  );

  for (const el of candidates) {
    if (el.children && el.children.length > 6) continue;
    const text = String(el.textContent || "").trim();
    if (!/vibro\s*shot/i.test(text)) continue;

    if (el.tagName === "TR") {
      const cells = el.querySelectorAll("td");
      if (cells.length >= 2) {
        return cells[cells.length - 1];
      }
    }

    const valueEl = el.querySelector(
      ".value, .val, .stat-value, .count, span:last-child, b:last-child, strong:last-child"
    );
    if (valueEl && valueEl !== el && !/vibro\s*shot/i.test(valueEl.textContent || "")) {
      return valueEl;
    }
  }

  return null;
}

function applyVibroShotValueToDom(val) {
  if (typeof val !== "number" || isNaN(val)) return;
  const targetCell = findVibroShotRowElement();
  if (!targetCell) return;
  const formatted = Number(val).toLocaleString("id-ID");
  if (String(targetCell.textContent || "").trim() !== formatted) {
    targetCell.textContent = formatted;
  }
}

window.syncVibroShotRekap = async function (forceReload = false) {
  const data = await loadSpPartesVibroData(forceReload);
  if (!data) return 0;

  const vibroIndex = buildVibroIndexFromBlockPayloads(data);

  if (window._inventorySourceCache?.loaded) {
    ["east", "central", "west"].forEach((bKey) => {
      Object.keys(window._inventorySourceCache.blocks[bKey]).forEach((line) => {
        window._inventorySourceCache.blocks[bKey][line].shot =
          vibroIndex.byBlockLine[bKey]?.[line] || 0;
      });
    });
    window._inventorySourceCache.vibroByBlock = vibroIndex.byBlock;
    window._inventorySourceCache.vibroUnmatched = vibroIndex.unmatchedCount;
    window.renderInventoryRekap();
  } else {
    const activeVal = getActiveVibroDisplayValue();
    if (typeof activeVal === "number") {
      applyVibroShotValueToDom(activeVal);
    }
  }

  return data.total;
};

async function loadInventoryDataset() {
  try {
    const [eastMain, eastA, eastB, central, west, offsetData, centralBorData] = await Promise.all([
      fetchInventoryJsonOptional("/static/East_Block_leaflet.geojson"),
      fetchInventoryJsonOptional("/static/EastA_Block_leaflet.geojson"),
      fetchInventoryJsonOptional("/static/EastB_Block_leaflet.geojson"),
      fetchInventoryJsonOptional("/static/Central_Block.geojson"),
      fetchInventoryJsonOptional("/static/West_Block.geojson"),
      fetchInventoryJsonOptional("/static/Offset_kompen_leaflet.geojson"),
      typeof fetchFirstAvailableJson === "function"
        ? fetchFirstAvailableJson([
            "/static/Central_Bor_leaflet.geojson",
            "/static/geojson/Central_Bor_leaflet.geojson"
          ]).then((r) => r?.json || null)
        : fetchInventoryJsonOptional("/static/Central_Bor_leaflet.geojson")
    ]);

    const blocks = { east: {}, central: {}, west: {} };
    const spTokenLocations = new Map();

    const scanTheoreticalFile = (geojson, blockKey) => {
      if (!geojson || !Array.isArray(geojson.features)) return;

      geojson.features.forEach((feat) => {
        const p = feat.properties || {};
        const spToken = getTheoSpIdToken(p);
        if (!spToken) return;

        const line = extractInvLineFromProps(p);
        if (line === "-") return;

        if (!blocks[blockKey][line]) {
          blocks[blockKey][line] = { total: 0, sudahBor: 0, belumBor: 0, shot: 0 };
        }

        blocks[blockKey][line].total += 1;

        if (!spTokenLocations.has(spToken)) {
          spTokenLocations.set(spToken, []);
        }
        spTokenLocations.get(spToken).push({ blockKey, line });
      });
    };

    scanTheoreticalFile(eastMain, "east");
    scanTheoreticalFile(eastA, "east");
    scanTheoreticalFile(eastB, "east");
    scanTheoreticalFile(central, "central");
    scanTheoreticalFile(west, "west");

    const matchedSpByBlockLine = { east: {}, central: {}, west: {} };
    let offsetReadCount = 0;
    let offsetMatchedCount = 0;

    const registerBorFeature = (feat, forcedBlockKey = null) => {
      const p = feat.properties || {};
      const spToken = getOffsetSpToken(p);
      if (!spToken) return false;

      offsetReadCount += 1;
      const locs = spTokenLocations.get(spToken);
      let matchedAny = false;

      if (locs && locs.length > 0) {
        const propLineRaw =
          p.Line ?? p.line ?? p.LINE ?? p.Line_Name ?? p.LINE_NAME ?? p.LINE_NO ?? "";
        const propLine = propLineRaw !== "" ? normalizeInvLine(propLineRaw) : null;

        locs.forEach((loc) => {
          if (forcedBlockKey && loc.blockKey !== forcedBlockKey) return;
          if (propLine && propLine !== "-" && loc.line !== propLine) return;

          if (!matchedSpByBlockLine[loc.blockKey][loc.line]) {
            matchedSpByBlockLine[loc.blockKey][loc.line] = new Set();
          }
          matchedSpByBlockLine[loc.blockKey][loc.line].add(spToken);
          matchedAny = true;
        });
      }

      if (matchedAny) offsetMatchedCount += 1;
      return matchedAny;
    };

    if (offsetData && Array.isArray(offsetData.features)) {
      offsetData.features.forEach((feat) => registerBorFeature(feat, null));
    }

    let centralBorReadCount = 0;
    let centralBorMatchedCount = 0;
    if (centralBorData && Array.isArray(centralBorData.features)) {
      centralBorData.features.forEach((feat) => {
        const beforeRead = offsetReadCount;
        const matched = registerBorFeature(feat, "central");
        if (offsetReadCount > beforeRead) centralBorReadCount += 1;
        if (matched) centralBorMatchedCount += 1;
      });
    }

    const vibroData = await loadSpPartesVibroData(false);
    const vibroIndex = buildVibroIndexFromBlockPayloads(vibroData);

    ["east", "central", "west"].forEach((bKey) => {
      Object.keys(blocks[bKey]).forEach((line) => {
        const totalSp = blocks[bKey][line].total;
        const matchedSet = matchedSpByBlockLine[bKey]?.[line] || new Set();
        const sudahBor = Math.min(totalSp, matchedSet.size);
        const shotLine = vibroIndex.byBlockLine[bKey]?.[line] || 0;
        const belumBor = Math.max(0, totalSp - sudahBor - shotLine);

        blocks[bKey][line].sudahBor = sudahBor;
        blocks[bKey][line].shot = shotLine;
        blocks[bKey][line].belumBor = belumBor;
      });
    });

    window._inventorySourceCache = {
      loaded: true,
      blocks,
      vibroByBlock: vibroIndex.byBlock,
      vibroUnmatched: vibroIndex.unmatchedCount
    };

    console.log(
      `✅ Inventory (.5): bor terbaca=${offsetReadCount} (Central=${centralBorReadCount}), cocok=${offsetMatchedCount} (Central=${centralBorMatchedCount})`
    );

    renderInventoryRekap();
  } catch (err) {
    console.warn("Peringatan muat data inventory:", err);
  }
}

window.renderInventoryRekap = function () {
  const selectEl = document.getElementById("inventoryBlockSelect");
  const tbody = document.getElementById("inventoryTableBody");
  const dateLabel = document.getElementById("inventoryTanggalLabel");
  if (!selectEl || !tbody) return;

  const selectedBlock = selectEl.value || "east";
  const lineMap = window._inventorySourceCache.blocks[selectedBlock] || {};

  const now = new Date();
  if (dateLabel) {
    dateLabel.textContent = now.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  const linesSorted = Object.keys(lineMap).sort((a, b) => {
    const numA = parseFloat(a);
    const numB = parseFloat(b);
    if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
    return a.localeCompare(b);
  });

  let grandTotal = 0;
  let grandSudah = 0;
  let grandShotLine = 0;
  let htmlRows = "";

  linesSorted.forEach((line, idx) => {
    const item = lineMap[line];
    const total = Number(item.total || 0);
    const sudah = Math.min(total, Number(item.sudahBor || 0));
    const shot = Number(item.shot || 0);
    const belum = Math.max(0, total - sudah - shot);
    const sisa = belum;
    const pctTase = total > 0 ? ((sudah / total) * 100).toFixed(2) + "%" : "0.00%";

    grandTotal += total;
    grandSudah += sudah;
    grandShotLine += shot;

    const rowBg = idx % 2 === 0 ? "#1e293b" : "#172033";
    htmlRows += `
      <tr style="background: ${rowBg}; color: #f8fafc;">
        <td style="padding: 6px; border: 1px solid #334155; font-weight: bold;">${line}</td>
        <td style="padding: 6px; border: 1px solid #334155;">${total.toLocaleString("id-ID")}</td>
        <td style="padding: 6px; border: 1px solid #334155; color: #4ade80; font-weight: bold;">${sudah.toLocaleString("id-ID")}</td>
        <td style="padding: 6px; border: 1px solid #334155; color: #facc15;">${belum.toLocaleString("id-ID")}</td>
        <td style="padding: 6px; border: 1px solid #334155;">${sisa.toLocaleString("id-ID")}</td>
        <td style="padding: 6px; border: 1px solid #334155; font-weight: bold;">${pctTase}</td>
        <td style="padding: 6px; border: 1px solid #334155; color: #fb923c; font-weight: bold;">${shot > 0 ? shot.toLocaleString("id-ID") : "-"}</td>
      </tr>
    `;
  });

  const blockVibroRaw = window._inventorySourceCache.vibroByBlock?.[selectedBlock] ?? grandShotLine;
  const totalVibroBlok = Math.max(grandShotLine, Number(blockVibroRaw || 0));
  const grandBelum = Math.max(0, grandTotal - grandSudah - totalVibroBlok);
  const grandPct = grandTotal > 0 ? ((grandSudah / grandTotal) * 100).toFixed(2) + "%" : "0.00%";

  const elTotal = document.getElementById("inv-total-teoritik");
  const elVibro = document.getElementById("inv-vibro-shot");
  const elSudah = document.getElementById("inv-sudah-bor");
  const elBelum = document.getElementById("inv-belum-bor");
  const elPct = document.getElementById("inv-progress-pct");

  if (elTotal) elTotal.textContent = grandTotal.toLocaleString("id-ID");
  if (elVibro) elVibro.textContent = totalVibroBlok.toLocaleString("id-ID");
  if (elSudah) elSudah.textContent = grandSudah.toLocaleString("id-ID");
  if (elBelum) elBelum.textContent = grandBelum.toLocaleString("id-ID");
  if (elPct) elPct.textContent = grandPct;

  tbody.innerHTML =
    htmlRows ||
    `<tr><td colspan="7" style="padding: 12px; color: #94a3b8;">Tidak ada data poin (.5) pada blok ini.</td></tr>`;
};

window.toggleInventoryModal = function () {
  const modal = document.getElementById("inventory-modal");
  if (!modal) return;
  const isHidden = window.getComputedStyle(modal).display === "none";
  if (isHidden) {
    modal.style.display = "flex";
    loadInventoryDataset();
  } else {
    modal.style.display = "none";
  }
};

(function watchVibroShotCell() {
  const observer = new MutationObserver(() => {
    const activeVal = getActiveVibroDisplayValue();
    if (typeof activeVal === "number") {
      applyVibroShotValueToDom(activeVal);
    }
  });

  const startObserver = () => {
    if (!document.body || document.body._vibroObserverAttached) return false;
    document.body._vibroObserverAttached = true;
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
    return true;
  };

  if (!startObserver()) {
    document.addEventListener("DOMContentLoaded", startObserver);
  }
})();

document.addEventListener("DOMContentLoaded", function () {
  loadInventoryDataset();
});

// --------------------------------------------------------------------------
// LAYER BATAS DESA (Batas_desa_leaflet.geojson) + LABEL WADMKD + PENCARIAN
// --------------------------------------------------------------------------
window.groupBatasDesa = window.groupBatasDesa || L.layerGroup();
window._villageSearchIndex = [];
window._batasDesaGeojsonCache = null;

function getVillageLabelText(props) {
  if (!props) return "";
  return String(props.WADMKD || props.NAMOBJ || "").trim();
}

function buildVillagePopupHtml(props) {
  const p = props || {};
  const namobj = p.NAMOBJ ?? "-";
  const wadmkc = p.WADMKC ?? "-";
  const wadmkd = p.WADMKD ?? "-";
  const wadmkk = p.WADMKK ?? "-";

  return `
    <div style="font-size: 12px; line-height: 1.5; min-width: 190px;">
      <div style="font-weight: bold; font-size: 13px; color: #0284c7; margin-bottom: 4px; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px;">
        🏘️ Info Batas Desa
      </div>
      <div><b>NAMOBJ:</b> ${namobj}</div>
      <div><b>WADMKC:</b> ${wadmkc}</div>
      <div><b>WADMKD:</b> ${wadmkd}</div>
      <div><b>WADMKK:</b> ${wadmkk}</div>
    </div>
  `;
}

function createVillageLabelIcon(labelText) {
  return L.divIcon({
    className: 'village-wadmkd-label',
    html: `<span style="
      display: inline-block;
      background: rgba(15, 23, 42, 0.78);
      color: #fde047;
      border: 1px solid rgba(253, 224, 71, 0.7);
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: bold;
      white-space: nowrap;
      text-shadow: 0 1px 2px rgba(0,0,0,0.9);
      pointer-events: none;
    ">${labelText}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0]
  });
}

async function fetchFirstAvailableJson(urls) {
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        return { json, url };
      }
    } catch (_) {
      // Coba kandidat path berikutnya
    }
  }
  return { json: null, url: null };
}

async function loadBatasDesaLayer() {
  const targetMap = window.currentMap || (typeof map !== "undefined" ? map : null);
  if (!targetMap) return null;

  try {
    const { json: geojsonData, url } = await fetchFirstAvailableJson([
      '/static/Batas_desa_leaflet.geojson',
      '/static/batas_desa_leaflet.geojson',
      '/static/geojson/Batas_desa_leaflet.geojson'
    ]);

    if (!geojsonData || !Array.isArray(geojsonData.features)) {
      console.warn("⚠️ Batas_desa_leaflet.geojson tidak ditemukan atau kosong.");
      return null;
    }

    window._batasDesaGeojsonCache = geojsonData;
    window.groupBatasDesa.clearLayers();
    window._villageSearchIndex = [];

    const labelMarkersGroup = L.layerGroup();

    const geoJsonLayer = L.geoJSON(geojsonData, {
      style: function () {
        return {
          color: '#facc15',
          weight: 2,
          opacity: 0.9,
          fillColor: '#facc15',
          fillOpacity: 0.06,
          dashArray: '5, 4'
        };
      },
      onEachFeature: function (feature, layer) {
        const p = feature.properties || {};
        const wadmkd = String(p.WADMKD || "").trim();
        const namobj = String(p.NAMOBJ || "").trim();
        const wadmkc = String(p.WADMKC || "").trim();
        const wadmkk = String(p.WADMKK || "").trim();

        layer.bindPopup(buildVillagePopupHtml(p));

        const labelText = getVillageLabelText(p);
        let centerLatLng = null;
        if (layer.getBounds && layer.getBounds().isValid()) {
          centerLatLng = layer.getBounds().getCenter();
        }

        if (labelText && centerLatLng) {
          const lblMarker = L.marker(centerLatLng, {
            icon: createVillageLabelIcon(labelText),
            interactive: false
          });
          labelMarkersGroup.addLayer(lblMarker);
        }

        const searchTokens = [wadmkd, namobj, wadmkc, wadmkk]
          .filter(Boolean)
          .map(s => s.toLowerCase());

        if (searchTokens.length > 0) {
          window._villageSearchIndex.push({
            wadmkd,
            namobj,
            wadmkc,
            wadmkk,
            searchText: searchTokens.join(" | "),
            layer,
            geometry: feature.geometry,
            centerLatLng
          });
        }
      }
    });

    window.groupBatasDesa.addLayer(geoJsonLayer);

    let hoveredVillageItem = null;

    const setVillageHoverState = (item, active) => {
      if (!item || !item.layer) return;
      const l = item.layer;
      if (active) {
        if (l.setStyle) {
          l.setStyle({
            color: '#38bdf8',
            weight: 3.5,
            fillColor: '#38bdf8',
            fillOpacity: 0.25
          });
        }
        if (targetMap.getContainer) {
          targetMap.getContainer().style.cursor = 'pointer';
        }
        if (l._renderer && l._renderer._container) {
          l._renderer._container.style.cursor = 'pointer';
        }
      } else {
        geoJsonLayer.resetStyle(l);
        if (targetMap.getContainer) {
          targetMap.getContainer().style.cursor = '';
        }
        if (l._renderer && l._renderer._container) {
          l._renderer._container.style.cursor = '';
        }
      }
    };

    if (targetMap._villageHoverMoveHandler) {
      targetMap.off("mousemove", targetMap._villageHoverMoveHandler);
    }
    targetMap._villageHoverMoveHandler = function (e) {
      if (!targetMap.hasLayer(window.groupBatasDesa) || !e || !e.latlng) {
        if (hoveredVillageItem) {
          setVillageHoverState(hoveredVillageItem, false);
          hoveredVillageItem = null;
        }
        return;
      }

      const pt = [e.latlng.lng, e.latlng.lat];
      const found = window._villageSearchIndex.find(
        item => item.geometry && typeof pointInVillageGeometry === "function" && pointInVillageGeometry(pt, item.geometry)
      ) || null;

      if (found !== hoveredVillageItem) {
        if (hoveredVillageItem) {
          setVillageHoverState(hoveredVillageItem, false);
        }
        hoveredVillageItem = found;
        if (hoveredVillageItem) {
          setVillageHoverState(hoveredVillageItem, true);
        }
      } else if (hoveredVillageItem && targetMap.getContainer) {
        targetMap.getContainer().style.cursor = 'pointer';
      }
    };
    targetMap.on("mousemove", targetMap._villageHoverMoveHandler);

    if (targetMap._villageHoverOutHandler) {
      targetMap.off("mouseout", targetMap._villageHoverOutHandler);
    }
    targetMap._villageHoverOutHandler = function () {
      if (hoveredVillageItem) {
        setVillageHoverState(hoveredVillageItem, false);
        hoveredVillageItem = null;
      }
    };
    targetMap.on("mouseout", targetMap._villageHoverOutHandler);

    const syncVillageLabelsByZoom = () => {
      if (!targetMap.hasLayer(window.groupBatasDesa)) {
        if (targetMap.hasLayer(labelMarkersGroup)) {
          targetMap.removeLayer(labelMarkersGroup);
        }
        if (hoveredVillageItem) {
          setVillageHoverState(hoveredVillageItem, false);
          hoveredVillageItem = null;
        }
        return;
      }
      if (targetMap.getZoom() >= 13) {
        if (!targetMap.hasLayer(labelMarkersGroup)) {
          targetMap.addLayer(labelMarkersGroup);
        }
      } else {
        if (targetMap.hasLayer(labelMarkersGroup)) {
          targetMap.removeLayer(labelMarkersGroup);
        }
      }
    };

    targetMap.on("zoomend moveend", syncVillageLabelsByZoom);
    window.groupBatasDesa.on("add", syncVillageLabelsByZoom);
    window.groupBatasDesa.on("remove", () => {
      if (targetMap.hasLayer(labelMarkersGroup)) {
        targetMap.removeLayer(labelMarkersGroup);
      }
      if (hoveredVillageItem) {
        setVillageHoverState(hoveredVillageItem, false);
        hoveredVillageItem = null;
      }
    });

    if (!targetMap.hasLayer(window.groupBatasDesa)) {
      window.groupBatasDesa.addTo(targetMap);
    }
    syncVillageLabelsByZoom();

    console.log(`🏘️ Layer Batas Desa termuat (${url}): ${geojsonData.features.length} fitur.`);
    return geojsonData;
  } catch (err) {
    console.warn("Gagal memuat Batas_desa_leaflet.geojson:", err);
    return null;
  }
}

window.searchVillageBoundary = function (rawQuery) {
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q || !Array.isArray(window._villageSearchIndex) || window._villageSearchIndex.length === 0) {
    return false;
  }

  const targetMap = window.currentMap || (typeof map !== "undefined" ? map : null);
  if (!targetMap) return false;

  let match = window._villageSearchIndex.find(item =>
    item.wadmkd.toLowerCase() === q || item.namobj.toLowerCase() === q
  );
  if (!match) {
    match = window._villageSearchIndex.find(item =>
      item.wadmkd.toLowerCase().includes(q) || item.namobj.toLowerCase().includes(q)
    );
  }
  if (!match) {
    match = window._villageSearchIndex.find(item => item.searchText.includes(q));
  }

  if (match && match.layer) {
    if (!targetMap.hasLayer(window.groupBatasDesa)) {
      window.groupBatasDesa.addTo(targetMap);
    }
    if (match.layer.getBounds && match.layer.getBounds().isValid()) {
      targetMap.fitBounds(match.layer.getBounds(), { padding: [30, 30], maxZoom: 15 });
    } else if (match.centerLatLng) {
      targetMap.setView(match.centerLatLng, 15);
    }
    if (match.layer.openPopup) {
      setTimeout(() => match.layer.openPopup(), 250);
    }
    return true;
  }

  return false;
};

// --------------------------------------------------------------------------
// LAYER BANGUNAN_EAST (bangunan_leaflet.geojson.gz) & REKAP PER DESA
// --------------------------------------------------------------------------
window.groupBangunanEast = window.groupBangunanEast || L.layerGroup();
window._bangunanGeojsonCache = null;
window._bangunanSearchIndex = [];
window._bangunanRekapCache = {
  totalBangunan: 0,
  luarDesa: 0,
  rows: []
};
let _bangunanLoadingPromise = null;

function pointInRing(pt, ring) {
  const x = pt[0], y = pt[1];
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    const intersect = ((yi > y) !== (yj > y)) &&
      (x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInPolygonCoords(pt, polygonCoords) {
  if (!Array.isArray(polygonCoords) || polygonCoords.length === 0) return false;
  if (!pointInRing(pt, polygonCoords[0])) return false;
  for (let i = 1; i < polygonCoords.length; i++) {
    if (pointInRing(pt, polygonCoords[i])) return false;
  }
  return true;
}

function pointInVillageGeometry(pt, geometry) {
  if (!geometry || !pt) return false;
  if (geometry.type === "Polygon") {
    return pointInPolygonCoords(pt, geometry.coordinates);
  }
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.some(poly => pointInPolygonCoords(pt, poly));
  }
  return false;
}

function getBuildingRepresentativeLngLat(geometry) {
  if (!geometry || !geometry.coordinates) return null;
  const c = geometry.coordinates;

  if (geometry.type === "Point") {
    return Array.isArray(c) && c.length >= 2 ? [Number(c[0]), Number(c[1])] : null;
  }
  if (geometry.type === "LineString" || geometry.type === "MultiPoint") {
    const mid = c[Math.floor(c.length / 2)] || c[0];
    return Array.isArray(mid) && mid.length >= 2 ? [Number(mid[0]), Number(mid[1])] : null;
  }
  if (geometry.type === "Polygon") {
    const ring = c[0];
    if (!Array.isArray(ring) || ring.length === 0) return null;
    let sumLng = 0, sumLat = 0, cnt = 0;
    ring.forEach(pt => {
      if (Array.isArray(pt) && pt.length >= 2) {
        sumLng += Number(pt[0]);
        sumLat += Number(pt[1]);
        cnt += 1;
      }
    });
    return cnt > 0 ? [sumLng / cnt, sumLat / cnt] : null;
  }
  if (geometry.type === "MultiPolygon") {
    const firstPoly = c[0];
    if (Array.isArray(firstPoly) && Array.isArray(firstPoly[0]) && firstPoly[0].length > 0) {
      let sumLng = 0, sumLat = 0, cnt = 0;
      firstPoly[0].forEach(pt => {
        if (Array.isArray(pt) && pt.length >= 2) {
          sumLng += Number(pt[0]);
          sumLat += Number(pt[1]);
          cnt += 1;
        }
      });
      return cnt > 0 ? [sumLng / cnt, sumLat / cnt] : null;
    }
  }
  return null;
}

function formatBangunanTanggal(rawTanggal) {
  if (rawTanggal === undefined || rawTanggal === null || rawTanggal === "") return "-";

  if (typeof rawTanggal === "number" || /^\d+$/.test(String(rawTanggal).trim())) {
    let num = Number(rawTanggal);
    if (num > 0 && num < 1e11) num = num * 1000;
    const d = new Date(num);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      });
    }
  }

  const strVal = String(rawTanggal).trim();
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(strVal)) {
    return strVal;
  }

  const parsed = new Date(strVal);
  if (!isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
  }

  return strVal;
}

function getBangunanIdValue(props) {
  const p = props || {};
  return String(p.ID ?? p.id ?? p.Id ?? p.FID ?? "").trim();
}

function buildBangunanPopupHtml(props, matchedVillageName) {
  const p = props || {};

  const idBgn = getBangunanIdValue(p) || "-";
  const tglFormatted = formatBangunanTanggal(p.TANGGAL ?? p.Tanggal ?? p.tanggal);
  const namaPemilik = p["NAMA PEMILIK"] || p.Nama || p.nama || p.NAMA || "-";
  const humasPendata = p["HUMAS PENDATA"] || p.Humas || p.humas || "-";
  const pendampingDesa = p["PENDAMPING DESA"] || p.Pendamping || p.pendamping || "-";
  const jenisBangunan = p["J.BANGUNAN"] || p.Jenis || p.jenis || "-";
  const blokVal = p.BLOK || p.Blok || p.blok || "-";
  const lintasanVal = p.LINTASAN || p.Lintasan || p.lintasan || "-";
  const spVal = p.SP || p.Sp || p.sp || "-";

  const desaVal = matchedVillageName && matchedVillageName !== "-" && matchedVillageName !== "Luar Batas Desa"
    ? matchedVillageName
    : (p.DESA || p.Desa || p.WADMKD || "-");
  const kecamatanVal = p.KECAMATAN || p.Kecamatan || p.WADMKC || "-";
  const kabupatenVal = p.KABUPATEN || p.Kabupaten || p.WADMKK || "-";
  const surveiVal = p.Survei || p.SURVEI || p.survei || "-";

  return `
    <div style="font-size: 12px; line-height: 1.5; min-width: 225px;">
      <div style="font-weight: bold; font-size: 13px; color: #7c3aed; margin-bottom: 5px; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px;">
        🏠 Bangunan_East
      </div>
      <div><b>ID :</b> ${idBgn}</div>
      <div><b>Tanggal:</b> ${tglFormatted}</div>
      <div><b>Nama Pemilik:</b> ${namaPemilik}</div>
      <div><b>Humas Pendata:</b> ${humasPendata}</div>
      <div><b>Pendamping Desa:</b> ${pendampingDesa}</div>
      <div><b>J.Bangunan:</b> ${jenisBangunan}</div>
      <div><b>Blok:</b> ${blokVal}</div>
      <div><b>Lintasan:</b> ${lintasanVal}</div>
      <div><b>SP:</b> ${spVal}</div>
      <div><b>Desa:</b> ${desaVal}</div>
      <div><b>Kecamatan:</b> ${kecamatanVal}</div>
      <div><b>Kabupaten:</b> ${kabupatenVal}</div>
      <div><b>Survei:</b> ${surveiVal}</div>
    </div>
  `;
}

window.searchBangunanById = function (rawQuery) {
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q || !Array.isArray(window._bangunanSearchIndex) || window._bangunanSearchIndex.length === 0) {
    return false;
  }

  const targetMap = window.currentMap || (typeof map !== "undefined" ? map : null);
  if (!targetMap) return false;

  let match = window._bangunanSearchIndex.find(item => item.idLower === q);
  if (!match) {
    match = window._bangunanSearchIndex.find(item => item.idLower.includes(q));
  }

  if (match && match.layer) {
    if (!targetMap.hasLayer(window.groupBangunanEast)) {
      window.groupBangunanEast.addTo(targetMap);
    }

    if (match.latlng) {
      targetMap.setView(match.latlng, 18);
    } else if (match.layer.getBounds && match.layer.getBounds().isValid()) {
      targetMap.fitBounds(match.layer.getBounds(), { padding: [25, 25], maxZoom: 18 });
    }

    if (match.layer.openPopup) {
      setTimeout(() => match.layer.openPopup(), 200);
    }
    return true;
  }

  return false;
};

const BANGUNAN_GEOJSON_URLS = [
  '/static/bangunan_leaflet.geojson',
  '/static/Bangunan_East_leaflet.geojson',
  '/static/Bangunan_East.geojson',
  '/static/geojson/bangunan_leaflet.geojson'
];

const BATAS_DESA_GEOJSON_URLS = [
  '/static/Batas_desa_leaflet.geojson',
  '/static/batas_desa_leaflet.geojson',
  '/static/geojson/Batas_desa_leaflet.geojson'
];

function getLeafletMapInstance() {
  return window.currentMap || (typeof map !== "undefined" ? map : null);
}

function renderBangunanErrorRow(tbody, message) {
  if (!tbody) return;
  tbody.innerHTML = `
    <tr>
      <td colspan="6" style="padding: 14px; text-align: center; color: #f87171;">
        ${message}
      </td>
    </tr>
  `;
}

function getFeatureLatLng(feature, layer) {
  if (layer && typeof layer.getLatLng === "function") {
    return layer.getLatLng();
  }
  const repPt = getBuildingRepresentativeLngLat(feature?.geometry);
  if (repPt) {
    return L.latLng(repPt[1], repPt[0]);
  }
  if (layer && typeof layer.getBounds === "function" && layer.getBounds().isValid()) {
    return layer.getBounds().getCenter();
  }
  return null;
}

function createBangunanGeoJsonLayer(geojsonData, matchedVillagePerFeature) {
  let featCounter = 0;

  return L.geoJSON(geojsonData, {
    pointToLayer: function (_feature, latlng) {
      return L.circleMarker(latlng, {
        radius: 6,
        fillColor: '#c084fc',
        color: '#581c87',
        weight: 1.5,
        opacity: 1,
        fillOpacity: 0.9
      });
    },
    style: function () {
      return {
        color: '#7e22ce',
        weight: 2,
        opacity: 1,
        fillColor: '#c084fc',
        fillOpacity: 0.65
      };
    },
    onEachFeature: function (feature, layer) {
      const featIndex = featCounter++;
      const villageName =
          matchedVillagePerFeature.get(featIndex) || "Luar Batas Desa";

      layer.on("click", function () {
        if (!layer.getPopup()) {
          layer.bindPopup(buildBangunanPopupHtml(feature.properties, villageName));
        }
        layer.openPopup();
      });

      const idVal = getBangunanIdValue(feature.properties);
      if (idVal) {
        window._bangunanSearchIndex.push({
          id: idVal,
          idLower: idVal.toLowerCase(),
          layer,
          latlng: getFeatureLatLng(feature, layer)
        });
      }
    }
  });
}

async function fetchBangunanGeoJsonOnce() {
  if (window._bangunanGeojsonCache) {
    return {
      json: window._bangunanGeojsonCache,
      url: typeof resolveGeoJsonUrl === "function"
        ? resolveGeoJsonUrl("bangunan_leaflet.geojson.gz")
        : "bangunan_leaflet.geojson.gz"
    };
  }

  if (_bangunanLoadingPromise) {
    return await _bangunanLoadingPromise;
  }

  _bangunanLoadingPromise = (async () => {
    let bgnGeojson = null;
    let bgnUrl = "";

    if (typeof loadBangunanGzOnce === "function") {
      bgnGeojson = await loadBangunanGzOnce();
      bgnUrl = typeof resolveGeoJsonUrl === "function"
        ? resolveGeoJsonUrl("bangunan_leaflet.geojson.gz")
        : "bangunan_leaflet.geojson.gz";
    } else if (typeof fetchFirstAvailableJson === "function") {
      const res = await fetchFirstAvailableJson(BANGUNAN_GEOJSON_URLS);
      bgnGeojson = res.json;
      bgnUrl = res.url;
    }

    if (!bgnGeojson || !Array.isArray(bgnGeojson.features)) {
      return { json: null, url: bgnUrl };
    }

    const validFeatures = bgnGeojson.features.filter(
      f => f && f.geometry && f.geometry.coordinates
    );
    const normalized = { ...bgnGeojson, features: validFeatures };
    window._bangunanGeojsonCache = normalized;
    return { json: normalized, url: bgnUrl };
  })().finally(() => {
    _bangunanLoadingPromise = null;
  });

  return await _bangunanLoadingPromise;
}

async function loadBangunanEastLayer(options = { showOnMap: true }) {
  const targetMap = getLeafletMapInstance();
  const tbody = document.getElementById("bangunanRekapTableBody");

  try {
    const { json: bgnGeojson, url: bgnUrl } = await fetchBangunanGeoJsonOnce();
    if (!bgnGeojson || !Array.isArray(bgnGeojson.features)) {
      console.warn("⚠️ File bangunan_leaflet.geojson.gz tidak ditemukan atau tidak valid.");
      renderBangunanErrorRow(tbody, "File bangunan_leaflet.geojson.gz tidak ditemukan.");
      return;
    }

    let desaGeojson = window._batasDesaGeojsonCache;
    if (!desaGeojson && typeof loadBatasDesaLayer === "function") {
      desaGeojson = await loadBatasDesaLayer();
    }
    if (!desaGeojson && typeof fetchFirstAvailableJson === "function") {
      const desaRes = await fetchFirstAvailableJson(BATAS_DESA_GEOJSON_URLS);
      desaGeojson = desaRes.json;
    }

    const validFeatures = bgnGeojson.features;
    window.groupBangunanEast.clearLayers();
    window._bangunanSearchIndex = [];

    const aggregatedByVillage = new Map();
    const ensureVillageRow = (namaDesa, kecamatan = "-", kabupaten = "-") => {
      const cleanDesa = String(namaDesa || "").trim();
      const cleanKec = String(kecamatan || "-").trim();
      const cleanKab = String(kabupaten || "-").trim();
      const aggKey = `${cleanDesa.toLowerCase()}|${cleanKec.toLowerCase()}`;

      if (!aggregatedByVillage.has(aggKey)) {
        aggregatedByVillage.set(aggKey, {
          namaDesa: cleanDesa,
          kecamatan: cleanKec,
          kabupaten: cleanKab,
          jumlahBangunan: 0
        });
      }
      return aggregatedByVillage.get(aggKey);
    };

    const villageEntries = [];
    if (desaGeojson && Array.isArray(desaGeojson.features)) {
      desaGeojson.features.forEach((feat, idx) => {
        if (!feat || !feat.geometry) return;
        const dp = feat.properties || {};
        const namaDesa = String(
          dp.WADMKD || dp.NAMOBJ || dp.DESA || dp.Desa || `Desa #${idx + 1}`
        ).trim();
        const kecamatan = String(dp.WADMKC || dp.KECAMATAN || dp.Kecamatan || "-").trim();
        const kabupaten = String(dp.WADMKK || dp.KABUPATEN || dp.Kabupaten || "-").trim();

        ensureVillageRow(namaDesa, kecamatan, kabupaten);
        villageEntries.push({
          namaDesa,
          kecamatan,
          kabupaten,
          geometry: feat.geometry
        });
      });
    }

    const matchedVillagePerFeature = new Map();
    let luarDesaCount = 0;

    validFeatures.forEach((feat, fIdx) => {
      const pt = getBuildingRepresentativeLngLat(feat.geometry);
      const matchedVillage = pt
        ? villageEntries.find(v => pointInVillageGeometry(pt, v.geometry))
        : null;

      if (matchedVillage) {
        const row = ensureVillageRow(
          matchedVillage.namaDesa,
          matchedVillage.kecamatan,
          matchedVillage.kabupaten
        );
        row.jumlahBangunan += 1;
        matchedVillagePerFeature.set(fIdx, matchedVillage.namaDesa);
      } else {
        luarDesaCount += 1;
        matchedVillagePerFeature.set(fIdx, "Luar Batas Desa");
      }
    });

    const bgnLayer = createBangunanGeoJsonLayer(window._bangunanGeojsonCache, matchedVillagePerFeature);
    window.groupBangunanEast.addLayer(bgnLayer);

    if (options.showOnMap && targetMap && !targetMap.hasLayer(window.groupBangunanEast)) {
      window.groupBangunanEast.addTo(targetMap);
    }
    if (options.showOnMap && typeof bgnLayer.bringToFront === "function") {
      bgnLayer.bringToFront();
    }

    const sortedRows = Array.from(aggregatedByVillage.values()).sort((a, b) => {
      if (b.jumlahBangunan !== a.jumlahBangunan) return b.jumlahBangunan - a.jumlahBangunan;
      return a.namaDesa.localeCompare(b.namaDesa);
    });

    window._bangunanRekapCache = {
      totalBangunan: validFeatures.length,
      luarDesa: luarDesaCount,
      rows: sortedRows
    };

    console.log(
      `🏠 Layer Bangunan_East termuat (${bgnUrl}): ${validFeatures.length} bangunan | Luar desa: ${luarDesaCount}`
    );
    window.renderBangunanRekapTable();
  } catch (err) {
    console.error("Gagal memuat bangunan_leaflet.geojson.gz:", err);
    renderBangunanErrorRow(tbody, `Error memuat bangunan: ${err.message}`);
  }
}

window.renderBangunanRekapTable = function () {
  const tbody = document.getElementById("bangunanRekapTableBody");
  if (!tbody) return;

  const cache = window._bangunanRekapCache || { totalBangunan: 0, luarDesa: 0, rows: [] };
  const filterText = String(document.getElementById("bangunanFilterInput")?.value || "")
    .trim()
    .toLowerCase();
  const showZero = Boolean(document.getElementById("bangunanShowZeroCheckbox")?.checked);

  const activeVillages = cache.rows.filter(r => r.jumlahBangunan > 0);
  const topVillage = activeVillages[0] || null;

  const elTotalBgn = document.getElementById("bgn-total-bangunan");
  const elTotalDesa = document.getElementById("bgn-total-desa");
  const elTopDesa = document.getElementById("bgn-top-desa");
  const elLuarDesa = document.getElementById("bgn-luar-desa");

  if (elTotalBgn) elTotalBgn.textContent = cache.totalBangunan.toLocaleString('id-ID');
  if (elTotalDesa) elTotalDesa.textContent = activeVillages.length.toLocaleString('id-ID');
  if (elTopDesa) {
    elTopDesa.textContent = topVillage
      ? `${topVillage.namaDesa} (${topVillage.jumlahBangunan.toLocaleString('id-ID')})`
      : "-";
  }
  if (elLuarDesa) elLuarDesa.textContent = cache.luarDesa.toLocaleString('id-ID');

  const filteredRows = cache.rows.filter(row => {
    if (!showZero && row.jumlahBangunan <= 0) return false;
    if (!filterText) return true;
    return (
      row.namaDesa.toLowerCase().includes(filterText) ||
      row.kecamatan.toLowerCase().includes(filterText)
    );
  });

  if (filteredRows.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="padding: 14px; text-align: center; color: #94a3b8;">
          Tidak ada data desa yang cocok (centang "Tampilkan desa dengan 0 bangunan" jika ingin melihat semua desa).
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filteredRows
    .map((row, idx) => {
      const pct = cache.totalBangunan > 0
        ? ((row.jumlahBangunan / cache.totalBangunan) * 100).toFixed(2) + "%"
        : "0.00%";
      const bg = idx % 2 === 0 ? "#1e293b" : "#172033";
      const safeDesaParam = encodeURIComponent(row.namaDesa);

      return `
        <tr onclick="zoomKeDesaDariRekap('${safeDesaParam}')" title="Klik untuk zoom ke batas desa ${row.namaDesa}" style="background: ${bg}; color: #f8fafc; cursor: pointer;">
          <td style="padding: 7px 6px; border: 1px solid #334155; text-align: center;">${idx + 1}</td>
          <td style="padding: 7px 8px; border: 1px solid #334155; font-weight: bold; cursor: pointer;">${row.namaDesa}</td>
          <td style="padding: 7px 8px; border: 1px solid #334155; color: #cbd5e1;">${row.kecamatan}</td>
          <td style="padding: 7px 8px; border: 1px solid #334155; text-align: right; font-weight: bold; color: #4ade80;">${row.jumlahBangunan.toLocaleString('id-ID')}</td>
          <td style="padding: 7px 8px; border: 1px solid #334155; text-align: right;">${pct}</td>
          <td style="padding: 7px 6px; border: 1px solid #334155; text-align: center;">
            <button type="button" onclick="event.stopPropagation(); zoomKeDesaDariRekap('${safeDesaParam}')" style="background: #0284c7; color: #fff; border: none; padding: 3px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: bold;">🔍</button>
          </td>
        </tr>
      `;
    })
    .join("");
};

window.zoomKeDesaDariRekap = function (encodedNamaDesa) {
  const namaDesa = decodeURIComponent(encodedNamaDesa || "");
  toggleBangunanRekapModal();
  if (namaDesa && typeof window.searchVillageBoundary === "function") {
    setTimeout(() => window.searchVillageBoundary(namaDesa), 150);
  }
};

window.exportBangunanRekapCsv = function () {
  const rows = window._bangunanRekapCache?.rows || [];
  if (rows.length === 0) {
    alert("Belum ada data rekap bangunan untuk di-export.");
    return;
  }

  const csvLines = [
    "No,Nama_Desa,Kecamatan,Kabupaten,Jumlah_Bangunan",
    ...rows.map((r, idx) =>
      `${idx + 1},"${r.namaDesa}","${r.kecamatan}","${r.kabupaten}",${r.jumlahBangunan}`
    )
  ];

  const blob = new Blob(["\ufeff" + csvLines.join("\n")], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Rekap_Bangunan_Per_Desa_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

window.toggleBangunanRekapModal = async function () {
  const modal = document.getElementById("bangunan-rekap-modal");
  if (!modal) return;

  const isHidden = window.getComputedStyle(modal).display === "none";
  if (isHidden) {
    modal.style.display = "flex";
    if (!window._bangunanGeojsonCache) {
      const tbody = document.getElementById("bangunanRekapTableBody");
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" style="padding: 14px; text-align: center; color: #94a3b8;">Memuat data bangunan (.geojson.gz)...</td></tr>`;
      }
      await loadBangunanEastLayer({ showOnMap: true });
    } else {
      const targetMap = getLeafletMapInstance();
      if (targetMap && !targetMap.hasLayer(window.groupBangunanEast)) {
        window.groupBangunanEast.addTo(targetMap);
      }
      window.renderBangunanRekapTable();
    }
  } else {
    modal.style.display = "none";
  }
};

window.zoomKeDesaDariRekap = function (encodedNamaDesa) {
  const namaDesa = decodeURIComponent(encodedNamaDesa || "");
  const targetMap = getLeafletMapInstance();
  if (targetMap && !targetMap.hasLayer(window.groupBangunanEast)) {
    window.groupBangunanEast.addTo(targetMap);
  }
  toggleBangunanRekapModal();
  if (namaDesa && typeof window.searchVillageBoundary === "function") {
    setTimeout(() => window.searchVillageBoundary(namaDesa), 150);
  }
};

document.addEventListener("DOMContentLoaded", function () {
  setTimeout(async () => {
    if (typeof loadBatasDesaLayer === "function") {
      await loadBatasDesaLayer();
    }
    const targetMap = getLeafletMapInstance();
    if (targetMap && typeof targetMap.on === "function") {
      targetMap.on("overlayadd", function (e) {
        if (e.layer === window.groupBangunanEast && !window._bangunanGeojsonCache) {
          loadBangunanEastLayer({ showOnMap: true });
        }
      });
    }
  }, 450);

  const searchBoxEl = document.getElementById("searchBox");
  if (searchBoxEl) {
    searchBoxEl.addEventListener("keydown", async function (e) {
      if (e.key !== "Enter") return;
      const val = searchBoxEl.value.trim();
      if (!val) return;

      if (!window._bangunanGeojsonCache) {
        await loadBangunanEastLayer({ showOnMap: true });
      }

      setTimeout(() => {
        if (document.querySelector(".leaflet-popup")) return;
        if (typeof window.searchBangunanById === "function" && window.searchBangunanById(val)) {
          return;
        }
        if (typeof window.searchVillageBoundary === "function") {
          window.searchVillageBoundary(val);
        }
      }, 120);
    }, true);
  }
});
// --------------------------------------------------------------------------
// LAYER BOR CENTRAL (Central_Bor_leaflet.geojson) - WARNA MERAH (#ff0000)
// --------------------------------------------------------------------------
window.groupBorCentral = window.groupBorCentral || L.layerGroup();
window._borCentralGeojsonCache = null;

const BOR_CENTRAL_GEOJSON_URLS = [
  "/static/Central_Bor_leaflet.geojson",
  "/static/geojson/Central_Bor_leaflet.geojson"
];

function ensureBorCentralPane(targetMap) {
  if (!targetMap || typeof targetMap.createPane !== "function") return undefined;
  let pane = targetMap.getPane("borCentralPane");
  if (!pane) {
    pane = targetMap.createPane("borCentralPane");
  }
  pane.style.zIndex = 650;
  return "borCentralPane";
}

function buildBorCentralPopupHtml(props) {
  const p = props || {};
  const idTeoritik = p.id_teoritik || p.Id_teoritik || p.Id_teoritti || p.ID || p.FID || "-";
  const offsetText = p.Offset || p.offset || "Normal";
  const jarakVal = p.Jarak_Offset || p.jarak_offset || "0";
  const kompenVal = p.Kompen || p["Kompen ke"] || p.kompen || "0";
  const infoJarak = (String(jarakVal) !== "0" && String(jarakVal).trim() !== "") ? ` (${jarakVal} m)` : "";

  return `
    <div style="font-size:11px; font-family:sans-serif; line-height:1.45;">
      <b>🛠️ Info Bor Central</b><br>
      <b>Id_teoritik :</b> <span style="color:#ff0000; font-weight:bold;">${idTeoritik}</span><br>
      <b>Offset :</b> ${offsetText}${infoJarak}<br>
      <b>Kompen ke:</b> ${kompenVal}
    </div>
  `;
}

window.loadBorCentralLayer = async function () {
  const targetMap = window.currentMap || (typeof map !== "undefined" ? map : null);
  if (!targetMap || typeof L === "undefined") return null;

  try {
    const { json: centralData, url: bgnUrl } = await fetchFirstAvailableJson(BOR_CENTRAL_GEOJSON_URLS);

    if (!centralData || !Array.isArray(centralData.features)) {
      console.warn("⚠️ File Central_Bor_leaflet.geojson tidak ditemukan di /static/.");
      return null;
    }

    const validFeatures = centralData.features.filter(
      feat => feat && feat.geometry && feat.geometry.coordinates
    );

    const collectionToRender = {
      type: "FeatureCollection",
      features: validFeatures
    };

    window._borCentralGeojsonCache = collectionToRender;
    window.groupBorCentral.clearLayers();
    ensureBorCentralPane(targetMap);

    const borLayer = L.geoJSON(collectionToRender, {
      pane: "borCentralPane",
      pointToLayer: function (_feature, latlng) {
        return L.circleMarker(latlng, {
          pane: "borCentralPane",
          radius: 5,
          fillColor: "#ff0000",
          color: "#ff0000",
          weight: 1.5,
          opacity: 1,
          fillOpacity: 1
        });
      },
      style: function () {
        return {
          color: "#ff0000",
          weight: 2,
          opacity: 1,
          fillColor: "#ff0000",
          fillOpacity: 0.9
        };
      },
      onEachFeature: function (feature, layer) {
        layer.bindPopup(buildBorCentralPopupHtml(feature.properties));
      }
    });

    window.groupBorCentral.addLayer(borLayer);
    if (!targetMap.hasLayer(window.groupBorCentral)) {
      window.groupBorCentral.addTo(targetMap);
    }
    borLayer.eachLayer((lyr) => {
      if (typeof lyr.bringToFront === "function") {
        lyr.bringToFront();
      }
    });

    console.log(`🛠️ Layer Bor Central termuat (${bgnUrl}): ${validFeatures.length} fitur`);
    return collectionToRender;
  } catch (err) {
    console.error("Gagal memuat Central_Bor_leaflet.geojson:", err);
    return null;
  }
};

document.addEventListener("DOMContentLoaded", function () {
  setTimeout(() => {
    if (typeof window.loadBorCentralLayer === "function") {
      window.loadBorCentralLayer();
    }
    if (typeof window.syncBorCountsFromGeojson === "function") {
      window.syncBorCountsFromGeojson();
    }
  }, 500);
});

window.addEventListener("load", function () {
  setTimeout(() => {
    if (typeof window.syncBorCountsFromGeojson === "function") {
      window.syncBorCountsFromGeojson();
    }
    const centralLen = window._borCentralGeojsonCache?.features?.length;
    if (typeof centralLen === "number" && typeof window.setOverlayCountByLayer === "function") {
      window.setOverlayCountByLayer(window.groupBorCentral, "bor central", centralLen);
    }
  }, 800);
});
// --------------------------------------------------------------------------
// FALLBACK POPUP & KURSOR TELUNJUK UNTUK SEMUA LAYER (TERMASUK EAST BLOK)
// --------------------------------------------------------------------------
(function attachUniversalPopupAndCursorFallback() {
  const getBorEastGroup = () => {
    if (typeof offsetLayerGroup !== "undefined" && offsetLayerGroup) return offsetLayerGroup;
    if (window.offsetLayerGroup) return window.offsetLayerGroup;
    return null;
  };

  const isSkippableLayer = (lyr) => {
    if (!lyr) return true;
    if (lyr instanceof L.TileLayer || lyr instanceof L.GridLayer) return true;
    if (lyr.options && lyr.options.interactive === false) return true;
    const cls = lyr.options?.icon?.options?.className || "";
    if (typeof cls === "string" && cls.includes("village-wadmkd-label")) return true;
    return false;
  };

  const getLayerReferencePoints = (layer, targetMap) => {
    const pts = [];
    if (!layer || !targetMap) return pts;

    if (typeof layer.getLatLng === "function") {
      const ll = layer.getLatLng();
      if (ll && !isNaN(ll.lat) && !isNaN(ll.lng)) pts.push(ll);
      return pts;
    }

    if (typeof layer.getLatLngs === "function") {
      const flattenLatLngs = (arr) => {
        if (!Array.isArray(arr)) return;
        arr.forEach((item) => {
          if (item && typeof item.lat === "number" && typeof item.lng === "number") {
            pts.push(item);
          } else if (Array.isArray(item)) {
            flattenLatLngs(item);
          }
        });
      };
      flattenLatLngs(layer.getLatLngs());
    }

    if (pts.length === 0 && typeof layer.getBounds === "function" && layer.getBounds().isValid()) {
      pts.push(layer.getBounds().getCenter());
    }

    return pts;
  };

  const findNearestInteractiveLayer = (root, targetMap, clickLatLng, maxMeters) => {
    if (!root || !targetMap || typeof clickLatLng?.lat !== "number") return null;
    let bestLayer = null;
    let bestDist = Infinity;

    const visit = (lyr) => {
      if (!lyr || isSkippableLayer(lyr)) return;

      if (typeof lyr.eachLayer === "function") {
        lyr.eachLayer(visit);
        return;
      }

      const hasPopup = typeof lyr.getPopup === "function" && Boolean(lyr.getPopup());
      const hasProps = Boolean(lyr.feature && lyr.feature.properties);
      if (!hasPopup && !hasProps) return;

      const pts = getLayerReferencePoints(lyr, targetMap);
      for (let i = 0; i < pts.length; i += 1) {
        const pt = pts[i];
        const d = targetMap.distance(clickLatLng, pt);
        if (d <= maxMeters && d < bestDist) {
          bestDist = d;
          bestLayer = lyr;
        }
      }
    };

    if (typeof root.eachLayer === "function") {
      root.eachLayer(visit);
    } else {
      visit(root);
    }

    return bestLayer;
  };

  const buildGenericFeaturePopupHtml = (layer) => {
    if (layer && typeof layer.getPopup === "function" && layer.getPopup()) {
      const content = layer.getPopup().getContent();
      if (content) return content;
    }

    const props = layer?.feature?.properties || {};
    const entries = Object.entries(props).filter(
      ([, val]) => val !== undefined && val !== null && String(val).trim() !== ""
    );

    if (entries.length === 0) {
      return `<div style="font-size:11px; font-family:sans-serif;"><b>ℹ️ Info Layer</b><br>Tidak ada detail atribut.</div>`;
    }

    const rowsHtml = entries
      .slice(0, 14)
      .map(([k, v]) => `<div><b>${k}:</b> ${String(v)}</div>`)
      .join("");

    return `
      <div style="font-size:11px; font-family:sans-serif; line-height:1.45; min-width:190px;">
        <div style="font-weight:bold; font-size:12px; color:#0284c7; margin-bottom:4px; border-bottom:1px solid #cbd5e1; padding-bottom:2px;">
          📌 Info Fitur
        </div>
        ${rowsHtml}
      </div>
    `;
  };

  const getActiveOverlayCandidates = (targetMap) => {
    const ordered = [];
    const seen = new Set();

    const addGroup = (grp) => {
      if (grp && !seen.has(grp) && targetMap.hasLayer(grp)) {
        seen.add(grp);
        ordered.push(grp);
      }
    };

    // Prioritas layer utama
    addGroup(window.groupBorCentral);
    addGroup(getBorEastGroup());
    addGroup(window.groupBangunanEast);

    // Semua layer lain yang sedang aktif di peta (termasuk East Blok & layer lainnya)
    if (typeof targetMap.eachLayer === "function") {
      targetMap.eachLayer((lyr) => {
        if (!lyr || isSkippableLayer(lyr) || seen.has(lyr)) return;
        if (typeof lyr.eachLayer === "function") {
          seen.add(lyr);
          ordered.push(lyr);
        }
      });
    }

    // Batas desa diletakkan paling akhir agar titik/garis/blok di atasnya diprioritaskan
    addGroup(window.groupBatasDesa);

    return ordered;
  };

  const bindUniversalHandlers = () => {
    const targetMap = window.currentMap || (typeof map !== "undefined" ? map : null);
    if (!targetMap || targetMap._universalPopupCursorBound) return false;
    targetMap._universalPopupCursorBound = true;

    const setMapCursor = (cursorVal) => {
      if (targetMap.getContainer) {
        targetMap.getContainer().style.cursor = cursorVal;
      }
      const panes = targetMap.getPanes ? targetMap.getPanes() : null;
      if (panes) {
        Object.values(panes).forEach((paneEl) => {
          if (paneEl && paneEl.style) {
            paneEl.style.cursor = cursorVal;
          }
          const canvases = paneEl?.querySelectorAll ? paneEl.querySelectorAll("canvas") : [];
          canvases.forEach((cvs) => {
            if (cvs && cvs.style) cvs.style.cursor = cursorVal;
          });
        });
      }
    };

    const getToleranceMeters = () => {
      const z = typeof targetMap.getZoom === "function" ? targetMap.getZoom() : 14;
      if (z >= 17) return 10;
      if (z >= 15) return 20;
      if (z >= 13) return 45;
      return 90;
    };

    targetMap.on("mousemove", function (e) {
      if (!e || !e.latlng) return;

      const tol = getToleranceMeters();
      const candidates = getActiveOverlayCandidates(targetMap);

      let hitFound = false;
      for (let i = 0; i < candidates.length; i += 1) {
        const grp = candidates[i];
        if (grp === window.groupBatasDesa) {
          if (
            Array.isArray(window._villageSearchIndex) &&
            typeof pointInVillageGeometry === "function" &&
            window._villageSearchIndex.some(
              (item) => item.geometry && pointInVillageGeometry([e.latlng.lng, e.latlng.lat], item.geometry)
            )
          ) {
            hitFound = true;
            break;
          }
        } else if (findNearestInteractiveLayer(grp, targetMap, e.latlng, tol)) {
          hitFound = true;
          break;
        }
      }

      setMapCursor(hitFound ? "pointer" : "");
    });

    targetMap.on("mouseout", function () {
      setMapCursor("");
    });

    targetMap.on("click", function (e) {
      if (!e || !e.latlng) return;

      const tol = getToleranceMeters();
      const candidates = getActiveOverlayCandidates(targetMap);

      for (let i = 0; i < candidates.length; i += 1) {
        const grp = candidates[i];
        if (grp === window.groupBatasDesa) continue;

        const hitLayer = findNearestInteractiveLayer(grp, targetMap, e.latlng, tol);
        if (hitLayer) {
          L.popup({ maxWidth: 340 })
            .setLatLng(e.latlng)
            .setContent(buildGenericFeaturePopupHtml(hitLayer))
            .openOn(targetMap);
          return;
        }
      }

      if (
        window.groupBatasDesa &&
        targetMap.hasLayer(window.groupBatasDesa) &&
        Array.isArray(window._villageSearchIndex) &&
        typeof pointInVillageGeometry === "function"
      ) {
        const pt = [e.latlng.lng, e.latlng.lat];
        const villageMatch = window._villageSearchIndex.find(
          (item) => item.geometry && pointInVillageGeometry(pt, item.geometry)
        );
        if (villageMatch && villageMatch.layer && villageMatch.layer.getPopup) {
          L.popup({ maxWidth: 300 })
            .setLatLng(e.latlng)
            .setContent(villageMatch.layer.getPopup().getContent())
            .openOn(targetMap);
        }
      }
    });

    return true;
  };

  if (!bindUniversalHandlers()) {
    const timer = setInterval(() => {
      if (bindUniversalHandlers()) clearInterval(timer);
    }, 300);
    setTimeout(() => clearInterval(timer), 10000);
  }
})();

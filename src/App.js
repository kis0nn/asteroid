
import React, { useState, useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const MOON_DISTANCE_KM = 384400; 

function EarthRadar({ asteroids, selectedAsteroid, onSelectAsteroid }) {
  if (asteroids.length === 0) {
    return null; 
  }

  let maxDistance = MOON_DISTANCE_KM * 2;
  for (let i = 0; i < asteroids.length; i++) {
    if (asteroids[i].missDistance > maxDistance) {
      maxDistance = asteroids[i].missDistance;
    }
  }

  const svgSize = 360;
  const center = svgSize / 2;
  const maxRadius = center - 40;
  const moonRadius = (MOON_DISTANCE_KM / maxDistance) * maxRadius;

  return (
    <div className="card bg-secondary text-light border-0 shadow h-100">
      <div className="card-body text-center d-flex flex-column justify-content-between">
        <div>
          <h3 className="card-title h5 text-light mb-1">Earth Proximity Radar</h3>
          <p className="text-secondary small mb-3">
            Interactive distance map relative to Earth and the Moon
          </p>

          <div className="d-flex justify-content-center align-items-center position-relative">
            <svg width={svgSize} height={svgSize} style={{ overflow: 'visible' }}>
              <circle cx={center} cy={center} r={maxRadius} fill="none" stroke="#444" strokeDasharray="4 4" />
              <circle cx={center} cy={center} r={maxRadius * 0.6} fill="none" stroke="#333" strokeDasharray="2 2" />

              <circle cx={center} cy={center} r={moonRadius} fill="none" stroke="#0dcaf0" strokeDasharray="5 5" strokeWidth="1.5" />
              <text x={center + moonRadius + 5} y={center - 5} fill="#0dcaf0" fontSize="10" fontWeight="bold">
                Moon Orbit (384.4k km)
              </text>

              <circle cx={center} cy={center} r="14" fill="#0d6efd" stroke="#6ea8fe" strokeWidth="3" />
              <text x={center} y={center + 4} fill="#fff" fontSize="10" fontWeight="bold" textAnchor="middle">🌍</text>

              {asteroids.map((asteroid, index) => {
                const angle = (index / asteroids.length) * 2 * Math.PI;
                const distanceRadius = (asteroid.missDistance / maxDistance) * maxRadius;
                
                const x = center + distanceRadius * Math.cos(angle);
                const y = center + distanceRadius * Math.sin(angle);

                let isSelected = false;
                if (selectedAsteroid && selectedAsteroid.name === asteroid.name) {
                  isSelected = true;
                }

                let dotColor = '#0d6efd'; 
                if (isSelected) {
                  dotColor = '#ffc107'; 
                } else if (asteroid.hazardous) {
                  dotColor = '#dc3545'; 
                }

                let dotSize = isSelected ? 8 : (asteroid.hazardous ? 7 : 5);

                return (
                  <g key={index} onClick={() => onSelectAsteroid(asteroid)} style={{ cursor: 'pointer' }}>
                    {isSelected && (
                      <circle cx={x} cy={y} r="14" fill="none" stroke="#ffc107" strokeWidth="2" />
                    )}
                    <circle cx={x} cy={y} r={dotSize} fill={dotColor} stroke={(asteroid.hazardous || isSelected) ? "#fff" : "none"} strokeWidth="1" />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="mt-3 p-2 rounded bg-dark border border-secondary text-start small">
          {selectedAsteroid ? (
            <div>
              <span className={"badge mb-1 " + (selectedAsteroid.hazardous ? "bg-danger" : "bg-info")}>
                {selectedAsteroid.hazardous ? '⚠️ Potentially Hazardous' : '🛡️ Safe Pass'}
              </span>
              <h6 className="mb-1 text-warning">{selectedAsteroid.name}</h6>
              <div><strong>Miss Distance:</strong> {selectedAsteroid.missDistance.toLocaleString()} km</div>
              <div><strong>Lunar Ratio:</strong> {(selectedAsteroid.missDistance / MOON_DISTANCE_KM).toFixed(2)}x Moon Distance</div>
              <div><strong>Diameter:</strong> ~{selectedAsteroid.size} meters</div>
              <div><strong>Speed:</strong> {selectedAsteroid.speed.toLocaleString()} km/h</div>
            </div>
          ) : (
            <span className="text-secondary">👆 Click an asteroid from any list, radar, or graph to inspect it.</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [asteroids, setAsteroids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAsteroid, setSelectedAsteroid] = useState(null);

  const startDate = '2026-07-14';
  const endDate = '2026-07-21';

  useEffect(() => {
    fetchAsteroids();
  }, []);

  async function fetchAsteroids() {
    setLoading(true);
    setSelectedAsteroid(null);

    try {
      const url = 'https://api.nasa.gov/neo/rest/v1/feed?start_date=' + startDate + '&end_date=' + endDate + '&api_key=DEMO_KEY';
      const response = await fetch(url);
      const data = await response.json();
      
      const allAsteroids = [];
      const groups = Object.values(data.near_earth_objects);
      for (let i = 0; i < groups.length; i++) {
        for (let j = 0; j < groups[i].length; j++) {
          allAsteroids.push(groups[i][j]);
        }
      }

      const cleanData = [];
      for (let i = 0; i < allAsteroids.length; i++) {
        const item = allAsteroids[i];
        cleanData.push({
          name: item.name,
          size: Math.round(item.estimated_diameter.meters.estimated_diameter_max),
          hazardous: item.is_potentially_hazardous_asteroid,
          missDistance: Math.round(parseFloat(item.close_approach_data[0].miss_distance.kilometers)),
          speed: Math.round(parseFloat(item.close_approach_data[0].relative_velocity.kilometers_per_hour))
        });
      }

      setAsteroids(cleanData);
    } catch (error) {
      console.error("Failed to fetch asteroid data:", error);
    }

    setLoading(false);
  }

  const hazardousAsteroids = [];
  const safeAsteroids = [];
  
  for (let i = 0; i < asteroids.length; i++) {
    if (asteroids[i].hazardous) {
      hazardousAsteroids.push(asteroids[i]);
    } else {
      safeAsteroids.push(asteroids[i]);
    }
  }
  
  hazardousAsteroids.sort((a, b) => a.missDistance - b.missDistance);
  safeAsteroids.sort((a, b) => a.missDistance - b.missDistance);

  return (
    <div className="container-fluid bg-dark text-light min-vh-100 p-4">
      <header className="mb-4">
        <h1 className="text-warning">NASA NeoWs Tracker</h1>
        <p className="text-secondary">Tracking Near-Earth Objects from {startDate} to {endDate}</p>
      </header>

      {hazardousAsteroids.length > 0 && (
        <div className="alert alert-danger shadow-sm border-0" role="alert">
          <strong>⚠️ Warning:</strong> {hazardousAsteroids.length} potentially hazardous object(s) detected in this timeframe.
        </div>
      )}

      <div className="row mt-4">
        <div className="col-lg-4 mb-4">
          <div className="card bg-secondary text-light border-0 h-100 shadow" style={{ maxHeight: '600px', overflowY: 'auto' }}>
            <div className="card-body">

              <h3 className="card-title h6 text-danger mb-1 fw-bold">
                ⚠️ Hazardous Approachers ({hazardousAsteroids.length})
              </h3>
              <p className="text-secondary extra-small mb-2" style={{ fontSize: '0.8rem' }}>
                Sorted by proximity (Closest / Most Dangerous first)
              </p>

              {loading ? (
                <p className="small">Scanning skies...</p>
              ) : (
                <ul className="list-group list-group-flush rounded mb-4">
                  {hazardousAsteroids.map((asteroid, i) => {
                    let isSelected = false;
                    if (selectedAsteroid && selectedAsteroid.name === asteroid.name) {
                      isSelected = true;
                    }

                    let rowClass = "list-group-item d-flex justify-content-between align-items-center border-secondary ";
                    if (isSelected) {
                      rowClass += "bg-warning text-dark fw-bold";
                    } else {
                      rowClass += "bg-dark text-light";
                    }

                    return (
                      <li key={"haz-" + i} onClick={() => setSelectedAsteroid(asteroid)} style={{ cursor: 'pointer' }} className={rowClass}>
                        <div>
                          <div style={{ fontSize: '0.9rem' }}>{asteroid.name}</div>
                          <small className={isSelected ? "text-dark" : "text-danger"} style={{ fontSize: '0.75rem' }}>
                            {asteroid.missDistance.toLocaleString()} km away
                          </small>
                        </div>
                        <span className={"badge rounded-pill " + (isSelected ? "bg-dark text-warning" : "bg-danger")}>
                          {asteroid.size}m
                        </span>
                      </li>
                    );
                  })}
                  
                  {hazardousAsteroids.length === 0 && (
                    <li className="list-group-item bg-dark text-light border-secondary small">
                      No hazardous objects detected in this date range.
                    </li>
                  )}
                </ul>
              )}

              <hr className="border-secondary my-3" />

              <h3 className="card-title h6 text-info mb-1 fw-bold">
                🛡️ Safe Approachers ({safeAsteroids.length})
              </h3>
              <p className="text-secondary extra-small mb-2" style={{ fontSize: '0.8rem' }}>
                Sorted by proximity (Closest first)
              </p>

              {loading ? (
                <p className="small">Scanning skies...</p>
              ) : (
                <ul className="list-group list-group-flush rounded">
                  {safeAsteroids.map((asteroid, i) => {
                    let isSelected = false;
                    if (selectedAsteroid && selectedAsteroid.name === asteroid.name) {
                      isSelected = true;
                    }

                    let rowClass = "list-group-item d-flex justify-content-between align-items-center border-secondary ";
                    if (isSelected) {
                      rowClass += "bg-warning text-dark fw-bold";
                    } else {
                      rowClass += "bg-dark text-light";
                    }

                    return (
                      <li key={"safe-" + i} onClick={() => setSelectedAsteroid(asteroid)} style={{ cursor: 'pointer' }} className={rowClass}>
                        <div>
                          <div style={{ fontSize: '0.9rem' }}>{asteroid.name}</div>
                          <small className={isSelected ? "text-dark" : "text-info"} style={{ fontSize: '0.75rem' }}>
                            {asteroid.missDistance.toLocaleString()} km away
                          </small>
                        </div>
                        <span className={"badge rounded-pill " + (isSelected ? "bg-dark text-warning" : "bg-info")}>
                          {asteroid.size}m
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}

            </div>
          </div>
        </div>

        <div className="col-lg-4 mb-4">
          {loading ? (
            <div className="card bg-secondary border-0 h-100 d-flex justify-content-center align-items-center">
              <div className="spinner-border text-warning" role="status"></div>
            </div>
          ) : (
            <EarthRadar asteroids={asteroids} selectedAsteroid={selectedAsteroid} onSelectAsteroid={setSelectedAsteroid} />
          )}
        </div>

        <div className="col-lg-4 mb-4">
          <div className="card bg-secondary border-0 h-100 shadow">
            <div className="card-body">
              <h3 className="card-title h5 text-light mb-4">Size vs. Miss Distance</h3>
              {loading ? (
                <div className="d-flex justify-content-center align-items-center h-100">
                  <div className="spinner-border text-warning" role="status"></div>
                </div>
              ) : (
                <div style={{ height: '360px', width: '100%' }}>
                  <ResponsiveContainer>
                    <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                      <XAxis type="number" dataKey="size" name="Diameter (m)" stroke="#aaa" />
                      <YAxis
                        type="number"
                        dataKey="missDistance"
                        name="Miss Distance"
                        stroke="#aaa"
                        tickFormatter={(value) => (value / 1000000).toFixed(1) + "M km"}
                      />
                      <Tooltip
                        cursor={{ strokeDasharray: '3 3' }}
                        contentStyle={{ backgroundColor: '#222', borderColor: '#444', color: '#fff' }}
                        formatter={(value, name) => {
                          if (name === 'Miss Distance') {
                            return [value.toLocaleString() + " km", name];
                          }
                          return [value + " m", name];
                        }}
                      />
                      <Scatter name="Asteroids" data={asteroids} onClick={(e) => setSelectedAsteroid(e.payload)} style={{ cursor: 'pointer' }}>
                        {asteroids.map((entry, index) => {
                          let isSelected = false;
                          if (selectedAsteroid && selectedAsteroid.name === entry.name) {
                            isSelected = true;
                          }

                          let cellColor = '#0d6efd';
                          if (isSelected) {
                            cellColor = '#ffc107';
                          } else if (entry.hazardous) {
                            cellColor = '#dc3545';
                          }

                          return (
                            <Cell
                              key={"cell-" + index}
                              fill={cellColor}
                              stroke={isSelected ? '#fff' : 'none'}
                              strokeWidth={isSelected ? 2 : 0}
                              r={isSelected ? 8 : 5}
                            />
                          );
                        })}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
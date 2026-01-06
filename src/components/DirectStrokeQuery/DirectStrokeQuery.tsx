import React, { useState, useRef, useEffect } from 'react';
import HanziWriter from 'hanzi-writer';
import type { CharacterData, StrokePath } from '../../types/character';
import { getLocalHanziData } from '../../utils/hanziData';
import './DirectStrokeQuery.css';

const DirectStrokeQuery: React.FC = () => {
    const [characterInput, setCharacterInput] = useState<string>('');
    const [characterData, setCharacterData] = useState<CharacterData | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const canvasRef = useRef<HTMLDivElement>(null);
    const staticCanvasRef = useRef<HTMLDivElement>(null);
    const writerRef = useRef<any>(null);
    const [isPlaying, setIsPlaying] = useState(true); // 默认自动播放
    const [playSpeed, setPlaySpeed] = useState<'slow' | 'medium' | 'fast'>('medium'); // 速度档位：慢、中、快
    const [isFullscreen, setIsFullscreen] = useState(false);

    // 速度档位对应的速率
    const getSpeedRatio = (speed: 'slow' | 'medium' | 'fast'): number => {
        switch (speed) {
            case 'slow': return 0.5;
            case 'medium': return 1;
            case 'fast': return 2;
            default: return 1;
        }
    };

    const handleQuery = async () => {
        if (!characterInput.trim()) {
            setLoadError('请输入一个汉字');
            return;
        }

        const char = characterInput.trim();
        if (char.length !== 1) {
            setLoadError('请输入单个汉字');
            return;
        }

        setIsLoading(true);
        setLoadError(null);

        try {
            let data: any;
            
            // 首先尝试从本地数据获取
            const localData = await getLocalHanziData(char);
            if (localData) {
                console.log('Using local data for character:', char);
                data = localData;
            } else {
                // 如果本地没有数据，则从网络加载
                console.log('Loading character data from network:', char);
                data = await HanziWriter.loadCharacterData(char);
            }

            // console.log('Raw character data:', data); // 调试信息

            // 创建模拟的 CharacterData 对象
            const mockCharacterData: CharacterData = {
                id: `direct-${char}`,
                char: char,
                pinyin: [], // HanziWriter 数据中不包含拼音
                definition: '直接查询的汉字',
                radical: '',
                totalStrokes: data.strokes.length,
                structure: '',
                components: [],
                strokes: data.strokes.map((stroke: any, index: number) => ({
                    id: index + 1,
                    path: stroke,
                    start: { x: 0, y: 0 },
                    end: { x: 0, y: 0 }
                }) as StrokePath),
                relatedCharacters: [],
                words: [],
                sentences: []
            };

            setCharacterData(mockCharacterData);
            
            // 初始化动态区域
            if (canvasRef.current && !writerRef.current) {
                initializeHanziWriter(char);
            }
            
            setIsLoading(false);
        } catch (error) {
            console.error('Failed to load character data:', error);
            setLoadError(`该汉字 "${char}" 暂不支持笔顺显示`);
            setIsLoading(false);
            setCharacterData(null);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleQuery();
        }
    };

    // 初始化汉字书写器 - 当字符或速度变化时重建实例
    useEffect(() => {
        // console.log('Initializing HanziWriter with character:', characterData?.char);

        if (canvasRef.current && characterData?.char) {
            setIsLoading(true);
            setLoadError(null);
            
            // 如果已有实例，先销毁
            if (writerRef.current && (writerRef.current as any).destroy) {
                (writerRef.current as any).destroy();
            }
            writerRef.current = null;
            
            // 使用预加载的数据初始化 HanziWriter，避免重复加载
            initializeHanziWriter(characterData.char);
        }

        // 清理函数
        return () => {
            if (writerRef.current && (writerRef.current as any).destroy) {
                (writerRef.current as any).destroy();
            }
        };
    }, [characterData?.char, playSpeed]); // 添加 playSpeed 作为依赖，速度变化时重建实例

    
    // 提取 HanziWriter 初始化逻辑为独立函数
    const initializeHanziWriter = (char: string) => {
        if (!canvasRef.current) return;
        
        // 清除之前的内容
        canvasRef.current.innerHTML = '';

        // 创建包含田字格背景的容器
        const container = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        container.setAttribute('width', '300');
        container.setAttribute('height', '300');
        container.setAttribute('viewBox', '0 0 100 100');
        container.setAttribute('style', 'width: 100%; height: 100%; position: absolute; top: 0; left: 0; z-index: 1;');

        // 添加田字格背景（确保是正方形）
        const lines = [
            { x1: 0, y1: 0, x2: 100, y2: 100 }, // 对角线
            { x1: 100, y1: 0, x2: 0, y2: 100 }, // 对角线
            { x1: 50, y1: 0, x2: 50, y2: 100 }, // 垂直线
            { x1: 0, y1: 50, x2: 100, y2: 50 }  // 水平线
        ];

        lines.forEach(line => {
            const svgLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            svgLine.setAttribute('x1', line.x1.toString());
            svgLine.setAttribute('y1', line.y1.toString());
            svgLine.setAttribute('x2', line.x2.toString());
            svgLine.setAttribute('y2', line.y2.toString());
            svgLine.setAttribute('stroke', '#DDD');
            svgLine.setAttribute('stroke-width', '0.3'); // 减小线宽
            container.appendChild(svgLine);
        });

        // 添加容器到 canvasRef
        canvasRef.current.appendChild(container);

        // 创建新的书写器实例，添加到子容器中以避免与背景冲突
        const charContainer = document.createElement('div');
        charContainer.style.position = 'absolute';
        charContainer.style.top = '0';
        charContainer.style.left = '0';
        charContainer.style.width = '100%';
        charContainer.style.height = '100%';
        charContainer.style.zIndex = '2';
        canvasRef.current.appendChild(charContainer);

        console.log('Creating HanziWriter instance for character:', char, 'speed:', playSpeed);
        const speedRatio = getSpeedRatio(playSpeed);
        console.log('speedRatio:', speedRatio);
        // 使用 HanziWriter 创建实例
        const writer = HanziWriter.create(charContainer, char, {
            width: 300,
            height: 300,
            padding: 5,
            showOutline: true,
            strokeAnimationSpeed: speedRatio,
            delayBetweenStrokes: 1000 / speedRatio,
            strokeColor: '#333333',
            outlineColor: '#e0e0e0',
            radicalColor: '#FF5722', // 设置偏旁部首为红色
            delayBetweenLoops: 1200, // 每隔2秒重复播放
            onLoadCharDataError: (error) => {
                console.error('Failed to load character data:', error);
                setLoadError(`该汉字 "${char}" 暂不支持笔顺显示`);
                setIsLoading(false);
            },
            onLoadCharDataSuccess: () => {
                // console.log('Character data loaded successfully:', data);
                setIsLoading(false);
                writerRef.current = writer;
                console.log('HanziWriter instance assigned to writerRef.current');

                // 自动开始循环播放
                if (writer) {
                    writer.loopCharacterAnimation();
                    setIsPlaying(true);
                }
            },
            onCorrectStroke: (data) => {
                console.log('Correct stroke:', data);
            },
            onComplete: () => {
                console.log('Animation completed');
                // loopCharacterAnimation 会自动循环，不需要手动调用
            }
        });
    };
    
    // 当 characterData 更新时，渲染静态笔顺
    useEffect(() => {
        if (characterData && characterData.char && staticCanvasRef.current) {
            // 从本地数据获取，如果不存在则从网络加载
            getLocalHanziData(characterData.char).then(async (localData) => {
                if (localData) {
                    console.log('Using local data for static rendering:', characterData.char);
                    renderStaticStrokes(localData);
                } else {
                    // 从 HanziWriter 加载字符数据用于静态展示
                    HanziWriter.loadCharacterData(characterData.char).then((data) => {
                        renderStaticStrokes(data);
                    }).catch((error) => {
                        console.error('Failed to load static character data:', error);
                        setLoadError(`该汉字 "${characterData.char}" 暂不支持笔顺显示`);
                    });
                }
            }).catch((error) => {
                console.error('Failed to get local data for static rendering:', error);
                // 如果本地数据获取失败，尝试网络加载
                HanziWriter.loadCharacterData(characterData.char).then((data) => {
                    renderStaticStrokes(data);
                }).catch((error) => {
                    console.error('Failed to load static character data:', error);
                    setLoadError(`该汉字 "${characterData.char}" 暂不支持笔顺显示`);
                });
            });
        }
    }, [characterData]);
    
    // 渲染静态笔顺（逐步展示）
    const renderStaticStrokes = (charData: any) => {
        if (!staticCanvasRef.current || !charData) return;

        // 清除之前的内容
        staticCanvasRef.current.innerHTML = '';

        try {
            // HanziWriter 的字符数据结构可能不同，我们需要正确获取笔画数据
            let strokes = charData.strokes;
            
            // 确保 strokes 是数组
            if (!Array.isArray(strokes)) {
                console.error('Invalid strokes data:', charData);
                return;
            }

            // console.log('Raw charData:', charData); // 调试信息

            // 创建容器
            const container = document.createElement('div');
            container.style.display = 'flex';
            container.style.flexWrap = 'wrap';
            container.style.gap = '10px';
            container.style.justifyContent = 'flex-start'; // 左对齐

            // 根据参考代码逻辑，逐步展示每一笔
            for (let i = 0; i < strokes.length; i++) {
                const strokesPortion = strokes.slice(0, i + 1);

                // 创建单个笔画容器
                const strokeContainer = document.createElement('div');
                strokeContainer.style.textAlign = 'center';

                const title = document.createElement('div');
                title.textContent = `第${i + 1}笔`;
                title.style.fontSize = '12px';
                title.style.marginBottom = '5px';
                title.style.color = '#666';
                // title.style.color = 'red';

                const svgContainer = document.createElement('div');
                svgContainer.style.width = '75px';
                svgContainer.style.height = '75px';
                svgContainer.style.border = '1px solid #EEE'
                svgContainer.style.borderRadius = '4px';
                svgContainer.style.position = 'relative';

                const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                svg.style.width = '75px';
                svg.style.height = '75px';
                svg.style.margin = '0 auto';
                svg.setAttribute('viewBox', '0 0 75 75'); // 设置viewBox来正确缩放

                // 添加田字格背景
                const lines = [
                    { x1: 0, y1: 0, x2: 75, y2: 75 }, // 对角线
                    { x1: 75, y1: 0, x2: 0, y2: 75 }, // 对角线
                    { x1: 37.5, y1: 0, x2: 37.5, y2: 75 }, // 垂直线
                    { x1: 0, y1: 37.5, x2: 75, y2: 37.5 }  // 水平线
                ];

                lines.forEach(line => {
                    const svgLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                    svgLine.setAttribute('x1', line.x1.toString());
                    svgLine.setAttribute('y1', line.y1.toString());
                    svgLine.setAttribute('x2', line.x2.toString());
                    svgLine.setAttribute('y2', line.y2.toString());
                    svgLine.setAttribute('stroke', '#DDD');
                    svgLine.setAttribute('stroke-width', '0.3');
                    svg.appendChild(svgLine);
                });

                var group = document.createElementNS('http://www.w3.org/2000/svg', 'g');

                // set the transform property on the g element so the character renders at 75x75
                var transformData = HanziWriter.getScalingTransform(75, 75);
                group.setAttributeNS(null, 'transform', transformData.transform);
                svg.appendChild(group);

                // 渲染当前笔画序列
                // console.log('Rendering strokesPortion:', strokesPortion); // 调试信息
                strokesPortion.forEach(function (stroke: any) {
                    // console.log('Processing stroke:', stroke); // 调试信息
                    // HanziWriter 的 stroke 数据可能直接是 path 字符串，或者是一个对象
                    let pathData;
                    if (typeof stroke === 'string') {
                        pathData = stroke;
                    } else if (stroke.path) {
                        pathData = stroke.path;
                    } else {
                        console.error('Invalid stroke format:', stroke);
                        return;
                    }
                    
                    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                    path.setAttributeNS(null, 'd', pathData);
                    // 样式字符路径
                    path.style.fill = '#555';
                    path.style.stroke = '#555';
                    path.style.strokeWidth = '2';
                    path.style.strokeLinecap = 'round';
                    path.style.strokeLinejoin = 'round';
                    group.appendChild(path); // 直接添加到svg而不是group
                    // console.log('Added path with d:', pathData);
                });
                // console.log('Number of children in svg:', svg.children.length); // 调试信息

                svgContainer.appendChild(svg);
                strokeContainer.appendChild(title);
                strokeContainer.appendChild(svgContainer);
                container.appendChild(strokeContainer);
            }

            staticCanvasRef.current.appendChild(container);
        } catch (error) {
            console.error('Error rendering static strokes:', error);
        }
    };

    // 开始动画
    const startAnimation = () => {
        // console.log('startAnimation called, isLoading:', isLoading, 'writerRef.current:', !!writerRef.current);
        if (!isLoading && writerRef.current && characterData) {
            // 使用 resumeAnimation 恢复播放，而不是从头开始
            if ((writerRef.current as any).resumeAnimation) {
                (writerRef.current as any).resumeAnimation();
            } else {
                writerRef.current.animateCharacter();
            }
            setIsPlaying(true);
        } else if (isLoading) {
            console.log('Still loading character data');
        } else {
            console.error('writerRef.current is null');
        }
    };

    // 暂停动画
    const pauseAnimation = () => {
        if (writerRef.current && (writerRef.current as any).pauseAnimation) {
            (writerRef.current as any).pauseAnimation();
            setIsPlaying(false);
        }
    };

    // 重播
    const replayAnimation = () => {
        // console.log('replayAnimation called, isLoading:', isLoading, 'writerRef.current:', !!writerRef.current);
        if (!isLoading && writerRef.current && characterData) {
            console.log('Calling loopCharacterAnimation for replay');
            // 使用 loopCharacterAnimation 确保重播后继续循环
            writerRef.current.loopCharacterAnimation();
            setIsPlaying(true);
        } else if (isLoading) {
            console.log('Still loading character data');
        } else {
            console.error('writerRef.current is null');
        }
    };


    // 监听全屏变化
    useEffect(() => {
        const handleFullscreenChange = () => {
            if (!document.fullscreenElement) {
                setIsFullscreen(false);
            }
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
        };
    }, []);

    return (
        <div className="direct-stroke-query">
            <div className="query-input-section">
                <div className="input-group">
                    <input
                        type="text"
                        value={characterInput}
                        onChange={(e) => setCharacterInput(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="输入单个汉字"
                        maxLength={1}
                        className="character-input"
                    />
                    <button
                        onClick={handleQuery}
                        className="query-button"
                        disabled={isLoading}
                    >
                        {isLoading ? '查询中...' : '查询'}
                    </button>
                </div>
                {loadError && (
                    <div className="error-message">{loadError}</div>
                )}
            </div>

            {characterData && (
                <div className="result-section">
                    <h4>笔顺演示 - <span className="chinese-font">{characterData.char}</span></h4>
                    <div className={`stroke-order-display ${isFullscreen ? 'fullscreen' : ''}`}>
                        <div className="stroke-display-container">
                            <div
                                ref={canvasRef}
                                className="hanzi-writer-container"
                                style={{ width: '300px', height: '300px', margin: '0 auto', position: 'relative' }}
                            />
                        </div>
                        <div className="stroke-controls">
                            <div className="control-group">
                                <button
                                    className={`control-button ${isPlaying ? 'playing' : ''}`}
                                    onClick={isPlaying ? pauseAnimation : startAnimation}
                                    disabled={isLoading}
                                >
                                    {isPlaying ? '暂停' : '播放'}
                                </button>
                                <button
                                    className="control-button"
                                    onClick={replayAnimation}
                                    disabled={isLoading}
                                >
                                    重播
                                </button>
                            </div>

                            <div className="control-group">
                                <div className="speed-control">
                                    <button
                                        className={`speed-button ${playSpeed === 'slow' ? 'active' : ''}`}
                                        onClick={() => setPlaySpeed('slow')}
                                        disabled={isLoading}
                                    >
                                        慢
                                    </button>
                                    <button
                                        className={`speed-button ${playSpeed === 'medium' ? 'active' : ''}`}
                                        onClick={() => setPlaySpeed('medium')}
                                        disabled={isLoading}
                                    >
                                        中
                                    </button>
                                    <button
                                        className={`speed-button ${playSpeed === 'fast' ? 'active' : ''}`}
                                        onClick={() => setPlaySpeed('fast')}
                                        disabled={isLoading}
                                    >
                                        快
                                    </button>
                                </div>
                            </div>
                        </div>
                        {/* 静态笔顺展示 */}
                        <div className="static-stroke-container">
                            <h3>静态笔顺</h3>
                            <div
                                ref={staticCanvasRef}
                                className="static-stroke-canvas"
                                style={{ width: '100%', minHeight: '100px', margin: '0 auto', padding: '10px' }}
                            />
                        </div>

                        {isLoading && (
                            <div className="loading-message">加载中...</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default DirectStrokeQuery;
#!/usr/bin/env python3
"""每个概念在画面道具上写什么字。

道具（店铺招牌、袋子圆标、合同抬头）里原本写死了「包子铺」「面粉」，
每期片子摆出来都是这几个字，看起来像同一批片子。
这里给每个概念一张表：iconText 会传给模板，道具就按这个字画。

约定：
- 道具是「画面上的一个物件」，字要短（≤4 字），要和该概念的生活场景对得上；
- 例子镜头的 lead（卡片标题）跟 iconText 是两回事，lead 写的是比喻，iconText 是道具上的字；
- 概念换了生活场景，这张表也要跟着换，别让道具和讲稿对不上。
"""
ICON_TEXT = {
    # 第 8–13 期
    "candlestick": "菜场",
    "volume": "集市",
    "moving-average": "",
    "rsi": "",
    "support-resistance": "",
    "pe-ratio": "面馆",
    # 第 14–18 期
    "turnover-rate": "餐馆",
    "short-selling": "典当行",
    "ipo": "奶茶店",
    "dividend": "大米",
    "price-limit": "菜场",
    # 第 19–23 期
    "lockup-expiry": "",
    "northbound": "交易所",
    "dollar-cost-averaging": "存款",
    "etf": "超市",
    "financial-statements": "便利店",
    # 更早的
    "fundamentals": "样板间",
    "technical-analysis": "水果摊",
    "news": "小吃店",
    "macd": "",
    "policy": "",
}


def for_spec(spec):
    """给 spec 里的 title/example 镜头补上 iconText。"""
    txt = ICON_TEXT.get(spec.get("id", ""), "")
    if not txt:
        return spec
    for s in spec.get("shots", []):
        if s.get("type") in ("title", "example") and s.get("icon") in ("shop", "bag", "contract"):
            s["iconText"] = txt
    return spec
